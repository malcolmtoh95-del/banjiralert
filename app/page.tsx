"use client";
import { useEffect, useState } from "react";
import { BottomNav, type Screen } from "@/components/bottom-nav";
import { ReporterScreen } from "@/components/reporter-screen";
import { CommandCenterScreen } from "@/components/command-center-screen";
import { PlanningAgentScreen } from "@/components/planning-agent-screen";
import { DemoMode } from "@/components/demo-mode";
import { LandingScreen } from "@/components/landing-screen";
export default function BanjirAlertApp() {
  const [screen, setScreen] = useState<Screen | null>(null);
  const [demo, setDemo] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState("");
  useEffect(() => {
    const sync = () => {
      const value = location.hash.slice(1);
      setDemo(value === "demo");
      setScreen(
        ["reporter", "command", "planning"].includes(value)
          ? (value as Screen)
          : null,
      );
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const navigate = (value: Screen) => {
    setDemo(false);
    setScreen(value);
    location.hash = value;
  };
  const startDemo = () => {
    setDemo(true);
    location.hash = "demo";
  };
  if (demo) return <DemoMode onExit={() => navigate("reporter")} />;
  if (!screen)
    return (
      <LandingScreen onEnter={() => navigate("reporter")} onDemo={startDemo} />
    );
  return (
    <div className="app-shell">
      <aside className="app-rail">
        <a href="#" className="brand">
          <img src="/AppLogo.png" alt="" width="40" height="40" />
          <span>
            Banjir<b>Alert</b>
          </span>
        </a>
        <p className="rail-caption">Community flood intelligence</p>
        <BottomNav activeScreen={screen} onNavigate={navigate} />
        <p className="rail-footer">
          From an observation
          <br />
          to a coordinated response.
        </p>
      </aside>
      <main className="workspace">
        <div className="prototype-strip">
          <span className="status-dot" />
          Working prototype · Reports are unverified. No emergency services are
          contacted.{" "}
          <button className="demo-entry-link" onClick={startDemo}>
            Explore demo mode →
          </button>
        </div>
        <div hidden={screen !== "reporter"}>
          <ReporterScreen
            active={screen === "reporter"}
            onSubmitted={(id) => {
              setSelectedAlert(id);
              navigate("command");
            }}
          />
        </div>
        {screen === "command" && (
          <CommandCenterScreen
            selectedId={selectedAlert}
            onPlan={(id) => {
              setSelectedAlert(id);
              navigate("planning");
            }}
          />
        )}
        {screen === "planning" && (
          <PlanningAgentScreen selectedId={selectedAlert} />
        )}
      </main>
    </div>
  );
}
