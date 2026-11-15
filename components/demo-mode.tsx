"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Send,
  Radio,
  ListChecks,
} from "lucide-react";

const zones = [
  {
    name: "Jalan Ampang",
    area: "Block 12 · Ampang",
    depth: "0.5 m",
    reports: 7,
    level: "High",
    x: 34,
    y: 35,
    color: "#f87171",
  },
  {
    name: "Taman Desa Wangsa",
    area: "Block 5 · Wangsa Maju",
    depth: "0.3 m",
    reports: 4,
    level: "Medium",
    x: 69,
    y: 53,
    color: "#fbbf24",
  },
  {
    name: "Jalan Ipoh Lama",
    area: "Batu · North district",
    depth: "0.2 m",
    reports: 3,
    level: "Medium",
    x: 22,
    y: 74,
    color: "#fbbf24",
  },
  {
    name: "Sri Petaling",
    area: "South district",
    depth: "0.1 m",
    reports: 2,
    level: "Low",
    x: 58,
    y: 83,
    color: "#60a5fa",
  },
];
const tasks = [
  [
    "Confirm the report with a second observer",
    "Check the location, observation time and reported depth from a safe position.",
    "High",
  ],
  [
    "Ask the response lead to assess assistance needs",
    "In this scenario, 47 residents may need support. Confirm the count and any mobility needs.",
    "High",
  ],
  [
    "Verify access with the responsible authority",
    "Do not assume a road is safe. Request current restrictions before choosing a route.",
    "High",
  ],
  [
    "Coordinate supplies at the designated relief point",
    "Confirm the receiving team and what is needed before moving supplies.",
    "Medium",
  ],
  [
    "Request a drainage assessment",
    "Record the suspected blockage for the assessment team; do not attempt to clear it in floodwater.",
    "Medium",
  ],
  [
    "Prepare a community update",
    "Separate confirmed observations from unknowns and include the next update time.",
    "Medium",
  ],
  [
    "Review check-ins and outstanding needs",
    "Follow up through established channels. A check-in is self-reported, not a verified rescue outcome.",
    "Low",
  ],
];
export function DemoMode({ onExit }: { onExit: () => void }) {
  const [tab, setTab] = useState(0);
  const [stage, setStage] = useState(0);
  const [selected, setSelected] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [assigned, setAssigned] = useState(false);
  const [safe, setSafe] = useState(false);
  const [filter, setFilter] = useState(false);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab]);
  const zone = zones[selected];
  function reset() {
    setTab(0);
    setStage(0);
    setSelected(0);
    setCompleted([]);
    setAssigned(false);
    setSafe(false);
    setFilter(false);
  }
  return (
    <div className="demo-shell">
      <header className="demo-top">
        <a className="brand" href="#">
          <img src="/AppLogo.png" width="40" height="40" alt="" />
          <span>
            Banjir<b>Alert</b>
          </span>
        </a>
        <div className="demo-toolbar">
          <span className="demo-badge">INTERACTIVE DEMO</span>
          <button className="secondary" onClick={reset}>
            <RotateCcw size={15} /> Reset demo
          </button>
          <button className="secondary" onClick={onExit}>
            Open working app <ArrowRight size={15} />
          </button>
        </div>
      </header>
      <div className="demo-intro">
        <div>
          <p className="eyebrow">A community report. A coordinated response.</p>
          <h1>Follow the signal.</h1>
          <p className="subtext">
            Explore a fictional flood scenario, from the first observation to
            the response checklist.
          </p>
        </div>
        <p className="demo-disclaimer">
          All reports, map positions and actions here are simulated. Nothing is
          sent or saved to the shared app. Reset or leave to start again.
        </p>
      </div>
      <nav className="demo-tabs" aria-label="Demo stages">
        {["Report & clarify", "See the situation", "Coordinate action"].map(
          (name, i) => (
            <button
              key={name}
              aria-current={tab === i ? "step" : undefined}
              onClick={() => setTab(i)}
            >
              <span>0{i + 1}</span>
              {name}
              <ArrowRight size={16} />
            </button>
          ),
        )}
      </nav>
      <main className="demo-main">
        {tab === 0 && (
          <div className="demo-columns">
            <section
              className="panel demo-chat"
              aria-label="Reporting conversation"
            >
              <div className="demo-card-heading">
                <div>
                  <p className="eyebrow">Perception + Socratic review</p>
                  <h2>BanjirAlert Reporter</h2>
                </div>
                <span className="demo-badge">SIMULATED</span>
              </div>
              <div className="demo-messages" aria-live="polite">
                <div className="demo-message">
                  <span className="demo-avatar">AI</span>
                  <p>
                    Hello! Share a photo or description of what you see. I’ll
                    help clarify the details before you submit a report.
                  </p>
                </div>
                {stage >= 1 && (
                  <>
                    <div className="demo-message from-resident">
                      <p>
                        <span className="demo-photo">
                          <Camera size={24} /> Sample observation · no actual
                          photo
                        </span>
                        Water is rising outside Block 12, Jalan Ampang. It has
                        been raining heavily and the drain looks blocked.
                      </p>
                      <span className="demo-avatar resident">You</span>
                    </div>
                    <div className="demo-message">
                      <span className="demo-avatar">AI</span>
                      <p>
                        I’ve noted the location and possible drainage issue.
                        Heavy rain alone doesn’t confirm the cause. When did you
                        observe this, and do you know the water depth without
                        entering the water?
                      </p>
                    </div>
                  </>
                )}
                {stage >= 2 && (
                  <>
                    <div className="demo-message from-resident">
                      <p>
                        About five minutes ago. The marked roadside gauge reads
                        0.5 m. I’m observing from upstairs.
                      </p>
                      <span className="demo-avatar resident">You</span>
                    </div>
                    <div className="demo-message">
                      <span className="demo-avatar">AI</span>
                      <p>
                        Thanks. I’ll record 0.5 m as a reported measurement, not
                        a verified one. The drainage issue still needs checking.
                      </p>
                    </div>
                  </>
                )}
                {stage === 3 && (
                  <div className="demo-success">
                    <CheckCircle2 size={20} /> Sample report added to your demo
                    Command Center.
                  </div>
                )}
              </div>
              <div className="demo-chat-action">
                {stage === 0 ? (
                  <button className="primary" onClick={() => setStage(1)}>
                    <Send size={17} /> Send sample observation
                  </button>
                ) : stage === 1 ? (
                  <button className="primary" onClick={() => setStage(2)}>
                    Answer the follow-up <ArrowRight size={17} />
                  </button>
                ) : stage === 2 ? (
                  <button className="primary" onClick={() => setStage(3)}>
                    Confirm sample report <CheckCircle2 size={17} />
                  </button>
                ) : (
                  <button
                    className="primary"
                    onClick={() => {
                      setSelected(0);
                      setTab(1);
                    }}
                  >
                    View in Command Center <ArrowRight size={17} />
                  </button>
                )}
              </div>
            </section>
            <aside className="demo-side">
              <section className="panel">
                <p className="eyebrow">What this demonstrates</p>
                <h2>Clarify before escalating.</h2>
                <p className="subtext">
                  The reporter doesn’t need to understand the system. A short
                  conversation helps separate what they saw from what they
                  suspect.
                </p>
                <ol className="demo-explainer">
                  <li>Capture a local observation.</li>
                  <li>Ask for missing context.</li>
                  <li>Let the resident review it.</li>
                  <li>Keep uncertainty in the handoff.</li>
                </ol>
              </section>
              <section className="panel">
                <h2>Report preview</h2>
                <dl className="demo-facts">
                  <dt>Location</dt>
                  <dd>
                    {stage ? "Block 12, Jalan Ampang" : "Awaiting observation"}
                  </dd>
                  <dt>Reported depth</dt>
                  <dd>
                    {stage >= 2 ? "0.5 m · unverified" : "Not yet provided"}
                  </dd>
                  <dt>Suspected cause</dt>
                  <dd>{stage ? "Blocked drainage / rainfall" : "Unknown"}</dd>
                  <dt>Status</dt>
                  <dd>
                    {stage === 3
                      ? "Submitted in demo"
                      : stage >= 2
                        ? "Ready for review"
                        : "Needs clarification"}
                  </dd>
                </dl>
              </section>
            </aside>
          </div>
        )}
        {tab === 1 && (
          <>
            <div className="demo-card-heading">
              <div>
                <p className="eyebrow">Ketua RT / NGO responder view</p>
                <h2>Command Center</h2>
              </div>
              <span className="demo-alert-badge">1 high-depth scenario</span>
            </div>
            <div className="demo-stats">
              <div>
                <strong>4</strong>
                <span>Sample locations</span>
              </div>
              <div>
                <strong>{16 + (stage === 3 ? 1 : 0)}</strong>
                <span>Simulated reports</span>
              </div>
              <div>
                <strong>{safe ? 1 : 0}</strong>
                <span>Demo check-ins</span>
              </div>
            </div>
            <div className="demo-signal">
              <Radio size={16} /> Scenario loaded · Select a zone to inspect the
              handoff.
            </div>
            <div className="demo-columns">
              <section>
                <div className="panel">
                  <div className="demo-card-heading">
                    <h2>Situation map</h2>
                    <span className="subtext">
                      Illustrative · not geographic
                    </span>
                  </div>
                  <div className="demo-map">
                    <svg
                      viewBox="0 0 600 300"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <pattern
                          id="demo-grid"
                          width="40"
                          height="40"
                          patternUnits="userSpaceOnUse"
                        >
                          <path
                            d="M40 0H0V40"
                            fill="none"
                            stroke="#263241"
                            strokeWidth="1"
                          />
                        </pattern>
                      </defs>
                      <rect width="600" height="300" fill="url(#demo-grid)" />
                      <path
                        d="M0 210L190 135 300 165 600 55M125 0L180 110 250 300M440 0L380 100 460 300"
                        stroke="#334155"
                        strokeWidth="10"
                        fill="none"
                      />
                      <path
                        d="M0 60Q200 30 280 150T600 210"
                        stroke="#173950"
                        strokeWidth="18"
                        fill="none"
                      />
                    </svg>
                    {zones.map((z, i) => (
                      <button
                        key={z.name}
                        aria-label={`Inspect ${z.name}`}
                        aria-pressed={selected === i}
                        onClick={() => setSelected(i)}
                        style={{
                          left: `${z.x}%`,
                          top: `${z.y}%`,
                          borderColor: z.color,
                          color: z.color,
                        }}
                        className="demo-map-zone"
                      >
                        <span>
                          {z.name
                            .replace("Taman Desa ", "")
                            .replace("Jalan ", "")}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="subtext">
                    Red: high reported depth · Amber: medium · Blue: low
                  </p>
                </div>
                <div className="panel demo-list">
                  <div className="demo-card-heading">
                    <h2>Sample reports</h2>
                    <label>
                      <input
                        type="checkbox"
                        checked={filter}
                        onChange={(e) => setFilter(e.target.checked)}
                      />{" "}
                      High only
                    </label>
                  </div>
                  {zones.map((z, i) =>
                    !filter || i === 0 ? (
                      <button
                        className="demo-zone-row"
                        key={z.name}
                        onClick={() => setSelected(i)}
                        aria-pressed={selected === i}
                      >
                        <span
                          className="demo-zone-number"
                          style={{ color: z.color }}
                        >
                          A00{i + 1}
                        </span>
                        <span>
                          <strong>{z.name}</strong>
                          <small>{z.area}</small>
                        </span>
                        <span>
                          {z.depth}
                          <small>
                            {z.reports + (i === 0 && stage === 3 ? 1 : 0)}{" "}
                            reports
                          </small>
                        </span>
                      </button>
                    ) : null,
                  )}
                </div>
              </section>
              <aside className="panel demo-detail">
                <p className="eyebrow">Selected scenario · A00{selected + 1}</p>
                <h2>{zone.name}</h2>
                <p className="subtext">{zone.area}</p>
                <div className="demo-depth" style={{ color: zone.color }}>
                  {zone.depth}
                  <span>reported water depth</span>
                </div>
                <span className="demo-badge">UNVERIFIED OBSERVATIONS</span>
                <p className="subtext">
                  {selected === 0
                    ? "Residents report rising water after heavy rain. A blocked drain is suspected. The response lead needs to verify conditions and assess assistance needs."
                    : "A nearby area has reported standing water. Confirm the observation time and any changes before deciding what response is needed."}
                </p>
                <dl className="demo-facts">
                  <dt>Review needed</dt>
                  <dd>Current conditions, cause and access</dd>
                  <dt>Response handoff</dt>
                  <dd>
                    {selected === 0 && assigned
                      ? "Community team assigned (simulated)"
                      : "Awaiting coordination"}
                  </dd>
                  <dt>Safety check-ins</dt>
                  <dd>
                    {safe
                      ? "1 simulated check-in at Block 12"
                      : "No demo check-in yet"}
                  </dd>
                </dl>
                {selected === 0 && (
                  <button
                    className="secondary"
                    disabled={assigned}
                    onClick={() => setAssigned(true)}
                  >
                    <ShieldCheck size={17} />
                    {assigned
                      ? "Team assigned in demo"
                      : "Simulate team assignment"}
                  </button>
                )}
                <button
                  className="primary"
                  onClick={() => {
                    setSelected(0);
                    setTab(2);
                  }}
                >
                  Explore the Ampang plan <ArrowRight size={17} />
                </button>
              </aside>
            </div>
          </>
        )}
        {tab === 2 && (
          <div className="demo-columns">
            <section className="panel">
              <div className="demo-card-heading">
                <div>
                  <p className="eyebrow">Planning Agent · Ampang scenario</p>
                  <h2>From reports to next steps.</h2>
                </div>
                <ListChecks size={25} />
              </div>
              <div className="demo-warning">
                Scenario briefing: rising water at Block 12. Reported depth 0.5
                m. Cause and access still need checking.
              </div>
              <p className="subtext">
                This prepared example shows the intended planning workflow.
                Select tasks to simulate progress.
              </p>
              <div className="demo-progress-label">
                <span>Plan progress</span>
                <strong>{completed.length}/7 tasks</strong>
              </div>
              <progress
                aria-label="Demo plan progress"
                max={7}
                value={completed.length}
              />
              <div className="demo-tasks">
                {tasks.map(([title, detail, priority], i) => (
                  <label
                    className={
                      completed.includes(i) ? "demo-task done" : "demo-task"
                    }
                    key={title}
                  >
                    <input
                      type="checkbox"
                      checked={completed.includes(i)}
                      onChange={() =>
                        setCompleted((prev) =>
                          prev.includes(i)
                            ? prev.filter((n) => n !== i)
                            : [...prev, i],
                        )
                      }
                    />
                    <span>
                      <small>
                        0{i + 1} · {priority} priority
                      </small>
                      <strong>{title}</strong>
                      <span>{detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
            <aside className="demo-side">
              <section className="panel">
                <p className="eyebrow">Close the loop</p>
                <h2>A check-in reaches the command view.</h2>
                <p className="subtext">
                  Try a simulated check-in from Block 12. Then return to the
                  Command Center to see the count change.
                </p>
                <button
                  className="primary"
                  disabled={safe}
                  onClick={() => setSafe(true)}
                >
                  <CheckCircle2 size={18} />
                  {safe ? "Demo check-in recorded" : "Simulate “I am safe”"}
                </button>
                {safe && (
                  <p className="demo-success" role="status">
                    Check-in visible in your demo Command Center.
                  </p>
                )}
                <button
                  className="secondary"
                  onClick={() => {
                    setSelected(0);
                    setTab(1);
                  }}
                >
                  Return to Command Center
                </button>
              </section>
              <section className="panel">
                <h2>Human review stays central.</h2>
                <p className="subtext">
                  A plan organises questions, owners and next steps. It doesn’t
                  prove a road is safe or that help has arrived.
                </p>
                <p className="subtext">
                  Ready to try your own input? The working app supports
                  Groq-assisted review and persistent reports.
                </p>
                <button className="secondary" onClick={onExit}>
                  Try the working app <ArrowRight size={16} />
                </button>
              </section>
            </aside>
          </div>
        )}
      </main>
      <footer className="demo-footer">
        Portfolio demonstration · Fictional scenario · No live warnings, sensors
        or emergency dispatch
      </footer>
    </div>
  );
}
