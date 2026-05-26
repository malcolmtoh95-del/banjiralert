"use client"

import { useState } from "react"
import { BottomNav, type Screen } from "@/components/bottom-nav"
import { ReporterScreen } from "@/components/reporter-screen"
import { CommandCenterScreen } from "@/components/command-center-screen"
import { PlanningAgentScreen } from "@/components/planning-agent-screen"
import { LandingScreen } from "@/components/landing-screen"

type AppState = "landing" | "app"

export default function BanjirAlertApp() {
  const [appState, setAppState] = useState<AppState>("landing")
  const [activeScreen, setActiveScreen] = useState<Screen>("reporter")

  if (appState === "landing") {
    return (
      <main
        className="flex flex-col w-full"
        style={{ height: "100dvh", background: "var(--background)", overflow: "hidden" }}
      >
        <LandingScreen onEnter={() => setAppState("app")} />
      </main>
    )
  }

  return (
    <main
      className="flex flex-col w-full"
      style={{
        height: "100dvh",
        background: "var(--background)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Screen container */}
      <div className="flex-1 overflow-hidden relative">
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{ opacity: activeScreen === "reporter" ? 1 : 0, pointerEvents: activeScreen === "reporter" ? "auto" : "none" }}
        >
          <ReporterScreen />
        </div>
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{ opacity: activeScreen === "command" ? 1 : 0, pointerEvents: activeScreen === "command" ? "auto" : "none" }}
        >
          <CommandCenterScreen />
        </div>
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{ opacity: activeScreen === "planning" ? 1 : 0, pointerEvents: activeScreen === "planning" ? "auto" : "none" }}
        >
          <PlanningAgentScreen />
        </div>
      </div>

      {/* Bottom navigation */}
      <BottomNav activeScreen={activeScreen} onNavigate={setActiveScreen} />
    </main>
  )
}
