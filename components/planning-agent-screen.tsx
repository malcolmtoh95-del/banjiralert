"use client";
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  ClipboardList,
  Share2,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { request, json, errorText } from "@/lib/client";
import { depthLabel, type Alert, type Plan } from "@/lib/types";
import { Busy, ErrorNotice, ScreenHeading } from "./workspace-ui";
export function PlanningAgentScreen({ selectedId }: { selectedId: string }) {
  const [alerts, setAlerts] = useState<Alert[]>([]),
    [id, setId] = useState(selectedId),
    [plan, setPlan] = useState<Plan | null>(null),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [safeLocation, setSafeLocation] = useState(""),
    [safe, setSafe] = useState(false),
    [savingSafe, setSavingSafe] = useState(false),
    [safeError, setSafeError] = useState(""),
    [loading, setLoading] = useState(true);
  const [replace, setReplace] = useState(false);
  const safeId = useRef("");
  useEffect(() => {
    const controller = new AbortController();
    request<Alert[]>("/api/alerts", { signal: controller.signal })
      .then((a) => {
        setAlerts(a);
        if (!selectedId && a[0]) setId(a[0].id);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorText(e));
      });
    return () => controller.abort();
  }, [selectedId]);
  useEffect(() => {
    setPlan(null);
    setError("");
    setNotice("");
    setReplace(false);
    if (!id) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    request<Plan | null>("/api/plans?alertId=" + encodeURIComponent(id), {
      signal: controller.signal,
    })
      .then(setPlan)
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorText(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);
  const alert = alerts.find((a) => a.id === id);
  const generate = async (mode: "groq" | "checklist") => {
    setBusy(mode === "groq" ? "Drafting with Groq…" : "Preparing checklist…");
    setError("");
    setNotice("");
    try {
      setPlan(await request<Plan>("/api/plans", json({ alertId: id, mode })));
      setReplace(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  };
  const toggle = async (taskId: string, completed: boolean) => {
    if (!plan) return;
    setBusy("Saving progress…");
    setError("");
    try {
      setPlan(
        await request<Plan>(
          "/api/plans",
          json({ alertId: id, planId: plan.id, taskId, completed }, "PATCH"),
        ),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  };
  const share = async () => {
    if (!plan || !alert) return;
    const text = `BanjirAlert — coordination draft (unverified)\n${alert.location}\n${plan.summary}\n\n${plan.items.map((i) => (i.completed ? "[x] " : "[ ] ") + i.text + " — " + i.detail).join("\n")}\nNo emergency services have been contacted by this app.`;
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Plan copied to clipboard.");
    } catch {
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "banjiralert-plan.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Plan downloaded as a text file.");
    }
  };
  const checkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSafe(true);
    setSafeError("");
    try {
      if (!safeId.current) safeId.current = crypto.randomUUID();
      await request(
        "/api/safe",
        json({ location: safeLocation, requestId: safeId.current }),
      );
      setSafe(true);
    } catch (e) {
      setSafeError(errorText(e));
    } finally {
      setSavingSafe(false);
    }
  };
  const completed = plan?.items.filter((i) => i.completed).length || 0;
  return (
    <div className="screen">
      <ScreenHeading
        eyebrow="03 / Coordinated next steps"
        title="Planning Agent"
      >
        Build a draft around a specific report. Review it with the responsible
        people before acting.
      </ScreenHeading>
      <div className="planning-layout">
        <section>
          <div className="panel">
            <label htmlFor="plan-alert">
              Plan for a reported location
              <select
                id="plan-alert"
                value={id}
                disabled={!!busy}
                onChange={(e) => setId(e.target.value)}
              >
                <option value="">Select an alert</option>
                {alerts.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.location}
                    {a.sample ? " (sample)" : ""}
                  </option>
                ))}
              </select>
            </label>
            {alert && (
              <p className="subtext mt-3">
                {depthLabel(alert.depthMeters)} · Suspected cause: {alert.cause}{" "}
                · {alert.sample ? "Sample scenario" : "Unverified report"}
              </p>
            )}
          </div>
          <ErrorNotice message={error} />
          {(busy || loading) && <Busy>{busy || "Loading saved plan…"}</Busy>}
          {plan ? (
            <div className="panel plan-summary">
              <div className="row-between">
                <span className="chip">
                  {plan.source === "groq"
                    ? "Groq-assisted draft"
                    : "Standard checklist"}
                </span>
                <button className="secondary" onClick={share}>
                  <Share2 size={16} />
                  Share plan
                </button>
              </div>
              <h2>Response coordination</h2>
              <p className="subtext">{plan.summary}</p>
              <div className="row-between mt-4">
                <span className="hint">Saved progress</span>
                <strong>
                  {completed}/{plan.items.length} complete
                </strong>
              </div>
              <progress
                value={completed}
                max={plan.items.length}
                aria-label="Plan completion"
              />
              {alert && plan.alertUpdatedAt !== alert.updatedAt && (
                <p className="notice">
                  This report has changed since the draft was created. Review
                  the new observations before using it.
                </p>
              )}
              {plan.items.map((item, i) => (
                <article
                  className={"task " + (item.completed ? "completed" : "")}
                  key={item.id}
                >
                  <input
                    type="checkbox"
                    aria-label={"Complete: " + item.text}
                    checked={item.completed}
                    disabled={!!busy}
                    onChange={(e) => toggle(item.id, e.target.checked)}
                  />
                  <div>
                    <div className="row-between">
                      <span className="eyebrow">
                        Step {i + 1} · {item.category}
                      </span>
                      <span
                        className={
                          "chip " + (item.priority === "High" ? "critical" : "")
                        }
                      >
                        {item.priority}
                      </span>
                    </div>
                    <h3>{item.text}</h3>
                    <p className="subtext">{item.detail}</p>
                  </div>
                </article>
              ))}
              {!replace && (
                <button
                  className="secondary mt-4"
                  disabled={!!busy}
                  onClick={() => setReplace(true)}
                >
                  <RefreshCw size={16} />
                  Create a new draft
                </button>
              )}
            </div>
          ) : (
            !loading && (
              <div className="panel empty">
                <ClipboardList size={32} />
                <h2>Start with the report</h2>
                <p className="subtext">
                  Generate a Groq-assisted draft or use a standard checklist.
                  Both can be reviewed, tracked and shared.
                </p>
              </div>
            )
          )}
          {(!plan || replace) && (
            <div className="panel">
              <p className="hint">
                {replace
                  ? "A new draft replaces this plan and its completion progress."
                  : "The AI has no live sensor, shelter or route data. Check its suggestions before acting."}
              </p>
              <div className="tool-row mt-3">
                <button
                  className="primary"
                  disabled={!id || !!busy || loading}
                  onClick={() => generate("groq")}
                >
                  <Sparkles size={17} />
                  {replace ? "Replace with AI draft" : "Generate AI draft"}
                </button>
                <button
                  className="secondary"
                  disabled={!id || !!busy || loading}
                  onClick={() => generate("checklist")}
                >
                  Use standard checklist
                </button>
                {replace && (
                  <button
                    className="text-button"
                    onClick={() => setReplace(false)}
                  >
                    Keep current plan
                  </button>
                )}
              </div>
            </div>
          )}
          {notice && (
            <p className="notice success" role="status">
              {notice}
            </p>
          )}
        </section>
        <aside>
          <form className="panel safety-panel" onSubmit={checkIn}>
            <span className="feature-icon green">
              <CheckCircle2 size={24} />
            </span>
            <h2>Let the team know you’re safe</h2>
            <p className="subtext">
              Record a check-in in the Command Center. This does not notify
              emergency services or your contacts.
            </p>
            <label htmlFor="safe-location">
              Your current area or landmark
              <input
                id="safe-location"
                required
                minLength={2}
                maxLength={160}
                placeholder="Where are you checking in from?"
                disabled={savingSafe || safe}
                value={safeLocation}
                onChange={(e) => {
                  setSafeLocation(e.target.value);
                  safeId.current = "";
                }}
              />
            </label>
            <ErrorNotice message={safeError} />
            {safe ? (
              <div className="notice success" role="status">
                <CheckCircle2 size={18} />
                Safety check-in saved
              </div>
            ) : (
              <button
                className="primary safe-button"
                disabled={savingSafe}
                type="submit"
              >
                {savingSafe ? "Saving check-in…" : "I am safe"}
              </button>
            )}
          </form>
          <div className="panel mt-4">
            <p className="eyebrow">Human review stays central</p>
            <p className="subtext">
              The plan helps organise what to verify and who to coordinate with.
              It is not an official warning or an evacuation route.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
