"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import {
  RefreshCw,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { request, json, errorText } from "@/lib/client";
import {
  TEAMS,
  depthLabel,
  type Alert,
  type FloodReport,
  type SafeStatus,
} from "@/lib/types";
import { Busy, ErrorNotice, ScreenHeading } from "./workspace-ui";
export function CommandCenterScreen({
  selectedId,
  onPlan,
}: {
  selectedId: string;
  onPlan: (id: string) => void;
}) {
  const [alerts, setAlerts] = useState<Alert[]>([]),
    [reports, setReports] = useState<FloodReport[]>([]),
    [safe, setSafe] = useState<SafeStatus[]>([]),
    [selected, setSelected] = useState(selectedId);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [status, setStatus] = useState("all"),
    [cause, setCause] = useState("all"),
    [search, setSearch] = useState(""),
    [samples, setSamples] = useState(true);
  const [team, setTeam] = useState(""),
    [message, setMessage] = useState(""),
    [sending, setSending] = useState(false),
    [dispatchError, setDispatchError] = useState(""),
    [notice, setNotice] = useState("");
  const detailRef = useRef<HTMLElement>(null);
  const load = useCallback(async () => {
    try {
      const [a, r, s] = await Promise.all([
        request<Alert[]>("/api/alerts"),
        request<FloodReport[]>("/api/reports"),
        request<SafeStatus[]>("/api/safe"),
      ]);
      setAlerts(a);
      setReports(r);
      setSafe(s);
      setError("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 10000);
    return () => clearInterval(timer);
  }, [load]);
  const filtered = alerts.filter(
    (a) =>
      (samples || !a.sample) &&
      (status === "all" || a.status === status) &&
      (cause === "all" || a.cause === cause) &&
      a.location.toLowerCase().includes(search.toLowerCase()),
  );
  const alert = alerts.find((a) => a.id === selected);
  const select = (id: string) => {
    setSelected(id);
    setTeam("");
    setMessage("");
    setNotice("");
    setDispatchError("");
    requestAnimationFrame(() => {
      if (window.matchMedia("(max-width:1100px)").matches)
        detailRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    });
  };
  const dispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alert) return;
    setSending(true);
    setDispatchError("");
    try {
      await request(
        "/api/alerts/" + alert.id + "/dispatch",
        json({ teamId: team, message }),
      );
      setNotice(
        "Dispatch assignment saved. No external team has been contacted.",
      );
      await load();
    } catch (e) {
      setDispatchError(errorText(e));
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="screen">
      <ScreenHeading
        eyebrow="02 / Shared situation"
        title="Command Center"
        action={
          <button
            className="secondary"
            onClick={() => {
              setLoading(true);
              void load();
            }}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        }
      >
        Review incoming reports, check what is missing, and record the response
        handoff.
      </ScreenHeading>
      <ErrorNotice message={error} />
      <div className="stats-grid">
        <div className="panel">
          <p className="hint">Community reports</p>
          <strong>{reports.length}</strong>
        </div>
        <div className="panel">
          <p className="hint">High-depth reports ≥ 0.5 m</p>
          <strong>
            {alerts.filter((a) => !a.sample && a.status === "critical").length}
          </strong>
        </div>
        <div className="panel">
          <p className="hint">Safety check-ins</p>
          <strong>{safe.length}</strong>
        </div>
      </div>
      <div className="filters panel">
        <label>
          Search location
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Street or area"
          />
        </label>
        <label>
          Reported level
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All levels</option>
            <option value="critical">High depth (≥ 0.5 m)</option>
            <option value="warning">Depth below 0.5 m</option>
            <option value="unconfirmed">Depth unknown</option>
          </select>
        </label>
        <label>
          Suspected cause
          <select value={cause} onChange={(e) => setCause(e.target.value)}>
            <option value="all">All causes</option>
            <option value="rainfall">Rainfall</option>
            <option value="drainage">Drainage</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={samples}
            onChange={(e) => setSamples(e.target.checked)}
          />
          Show sample alerts
        </label>
      </div>
      <div className="command-layout">
        <section aria-label="Flood alerts">
          <div className="section-title">
            <h2>Reported locations</h2>
            <span className="chip">{filtered.length}</span>
          </div>
          {loading && <Busy>Loading reports…</Busy>}
          <div className="alert-list">
            {filtered.map((a) => (
              <button
                key={a.id}
                className={
                  "panel alert-card " + (a.id === selected ? "selected" : "")
                }
                onClick={() => select(a.id)}
                aria-pressed={a.id === selected}
              >
                <div className="row-between">
                  <span className={"chip " + a.status}>
                    {a.status === "critical"
                      ? "High reported depth"
                      : a.status === "warning"
                        ? "Depth reported"
                        : "Depth unknown"}
                  </span>
                  <span className="hint">
                    {a.sample ? "Sample" : "Unverified"}
                  </span>
                </div>
                <h3>{a.location}</h3>
                <div className="row-between">
                  <span className="subtext">
                    {depthLabel(a.depthMeters)} · {a.reports} report
                    {a.reports === 1 ? "" : "s"}
                  </span>
                  <ArrowRight size={17} />
                </div>
                <p className="hint mt-2">
                  {a.dispatchedTeam
                    ? "Assignment recorded"
                    : new Date(a.updatedAt).toLocaleString()}
                </p>
              </button>
            ))}
          </div>
          {!loading && !filtered.length && (
            <div className="panel empty">
              <p>No reports match these filters.</p>
              <button
                className="secondary"
                onClick={() => {
                  setSearch("");
                  setCause("all");
                  setStatus("all");
                  setSamples(true);
                }}
              >
                Reset filters
              </button>
            </div>
          )}
        </section>
        <section
          ref={detailRef}
          className="panel incident-detail"
          aria-label="Selected alert"
        >
          {!alert ? (
            <div className="empty">
              <ShieldCheck size={32} />
              <h2>Select a report to review</h2>
              <p className="subtext">
                Check the observations, record a team assignment or open a
                coordination plan.
              </p>
            </div>
          ) : (
            <>
              <div className="row-between">
                <p className="eyebrow">
                  {alert.sample ? "Sample scenario" : "Community observation"}
                </p>
                <span className="chip">Not independently verified</span>
              </div>
              <h2>{alert.location}</h2>
              <div className="detail-grid">
                <div>
                  <p className="hint">Reported depth</p>
                  <strong>{depthLabel(alert.depthMeters)}</strong>
                </div>
                <div>
                  <p className="hint">Suspected cause</p>
                  <strong className="capitalize">{alert.cause}</strong>
                </div>
              </div>
              {alert.latitude !== null && alert.longitude !== null ? (
                <>
                  <iframe
                    title={"Map of " + alert.location}
                    className="incident-map"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${alert.longitude - 0.012},${alert.latitude - 0.008},${alert.longitude + 0.012},${alert.latitude + 0.008}&layer=mapnik&marker=${alert.latitude},${alert.longitude}`}
                  />
                  <a
                    className="text-button"
                    href={`https://www.openstreetmap.org/?mlat=${alert.latitude}&mlon=${alert.longitude}#map=16/${alert.latitude}/${alert.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPin size={15} />
                    Open map
                  </a>
                  <p className="hint">
                    Location reference only. The map does not show flood extent
                    or safe routes.
                  </p>
                </>
              ) : (
                <div className="notice">
                  No GPS position provided. Confirm the location before
                  coordinating a response.
                </div>
              )}
              <div className="observations">
                <h3>Reported observations</h3>
                {reports
                  .filter((r) => r.alertId === alert.id)
                  .map((r) => (
                    <blockquote key={r.id}>
                      <p>{r.text}</p>
                      <footer>
                        {new Date(r.timestamp).toLocaleString()} ·{" "}
                        {depthLabel(r.depthMeters)}
                      </footer>
                    </blockquote>
                  ))}
                {alert.sample && (
                  <p className="hint">
                    Illustrative alert for exploring the workflow. This is not a
                    current flood warning.
                  </p>
                )}
              </div>
              <button className="primary" onClick={() => onPlan(alert.id)}>
                Open coordination plan <ArrowRight size={17} />
              </button>
              <form onSubmit={dispatch} className="dispatch-form">
                <h3>Response assignment</h3>
                <p className="hint">
                  Record a handoff in this prototype. Contact the actual team
                  through your established channels.
                </p>
                {alert.dispatchedTeam ? (
                  <div className="notice success">
                    <ShieldCheck size={18} />
                    <span>Assigned to {alert.dispatchedTeam}</span>
                  </div>
                ) : (
                  <>
                    <label htmlFor="team">
                      Team
                      <select
                        id="team"
                        required
                        value={team}
                        disabled={sending}
                        onChange={(e) => setTeam(e.target.value)}
                      >
                        <option value="">Select a team</option>
                        {TEAMS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label htmlFor="dispatch-note">
                      Handoff note
                      <textarea
                        id="dispatch-note"
                        rows={2}
                        maxLength={1000}
                        value={message}
                        disabled={sending}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="What does the team need to check?"
                      />
                    </label>
                    <button
                      className="secondary"
                      type="submit"
                      disabled={sending || !team}
                    >
                      <Radio size={16} />
                      {sending ? "Saving…" : "Record dispatch"}
                    </button>
                  </>
                )}
                <ErrorNotice message={dispatchError} />
                {notice && (
                  <p role="status" className="hint">
                    {notice}
                  </p>
                )}
              </form>
            </>
          )}
        </section>
      </div>
      <section className="panel checkins">
        <h2>Recent safety check-ins</h2>
        <p className="hint">
          Self-reported in the prototype; not independently verified.
        </p>
        {safe.length ? (
          safe.slice(0, 5).map((s) => (
            <div className="row-between checkin" key={s.id}>
              <span>{s.location}</span>
              <time className="hint">
                {new Date(s.timestamp).toLocaleString()}
              </time>
            </div>
          ))
        ) : (
          <p className="subtext mt-3">
            No check-ins yet. You can record one from Planning.
          </p>
        )}
      </section>
    </div>
  );
}
