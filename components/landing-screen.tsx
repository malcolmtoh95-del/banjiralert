"use client";
import { ArrowRight, Brain, Shield, ListChecks } from "lucide-react";
export function LandingScreen({
  onEnter,
  onDemo,
}: {
  onEnter: () => void;
  onDemo: () => void;
}) {
  return (
    <main className="landing">
      <header className="landing-top">
        <a className="brand" href="#">
          <img src="/AppLogo.png" alt="" width="40" height="40" />
          <span>
            Banjir<b>Alert</b>
          </span>
        </a>
        <span className="chip">Community flood intelligence</span>
      </header>
      <div className="landing-body">
        <section>
          <p className="eyebrow">Report · Understand · Coordinate</p>
          <h1>
            Local observations.
            <br />
            <span>A clearer response.</span>
          </h1>
          <p className="landing-intro">
            Help turn what your community sees into a report people can review,
            a shared picture of the situation, and a plan for what comes next.
          </p>
          <div className="demo-landing-actions">
            <button className="primary" onClick={onDemo}>
              Explore interactive demo <ArrowRight size={19} />
            </button>
            <button className="secondary" onClick={onEnter}>
              Launch BanjirAlert
            </button>
          </div>
          <p className="subtext mt-4">
            A three-step walkthrough · No setup required
          </p>
          <p className="subtext mt-4">
            English · Bahasa Melayu · Bahasa Indonesia · ไทย
          </p>
        </section>
        <section className="landing-features" aria-label="How it works">
          {[
            {
              icon: Brain,
              title: "Perception Agent",
              text: "Describe what you see, add a photo or record a voice note. Review the AI’s interpretation before submitting.",
            },
            {
              icon: Shield,
              title: "Socratic review",
              text: "Clarify what is known and what still needs checking. Keep uncertainty visible in the Command Center.",
            },
            {
              icon: ListChecks,
              title: "Planning Agent",
              text: "Create a coordination draft from a selected report, assign a response team and track the next steps.",
            },
          ].map(({ icon: Icon, title, text }, i) => (
            <article className="panel" key={title}>
              <span className="feature-icon">
                <Icon size={22} />
              </span>
              <div>
                <p className="eyebrow">0{i + 1}</p>
                <h2>{title}</h2>
                <p className="subtext">{text}</p>
              </div>
            </article>
          ))}
        </section>
      </div>
      <footer className="landing-footer">
        Working prototype · Sample alerts are labelled. No live sensor feed or
        emergency-service connection.
      </footer>
    </main>
  );
}
