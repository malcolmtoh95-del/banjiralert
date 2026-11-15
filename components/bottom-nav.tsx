"use client";
import { MessageSquare, Shield, ListChecks } from "lucide-react";
export type Screen = "reporter" | "command" | "planning";
export function BottomNav({
  activeScreen,
  onNavigate,
}: {
  activeScreen: Screen;
  onNavigate: (screen: Screen) => void;
}) {
  return (
    <nav className="workspace-nav" aria-label="Main navigation">
      {[
        { id: "reporter" as const, label: "Reporter", icon: MessageSquare },
        { id: "command" as const, label: "Command", icon: Shield },
        { id: "planning" as const, label: "Planning", icon: ListChecks },
      ].map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onNavigate(id)}
          aria-current={activeScreen === id ? "page" : undefined}
        >
          <Icon size={21} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
