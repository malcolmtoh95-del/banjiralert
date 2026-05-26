"use client"

import { Home, Shield, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"

export type Screen = "reporter" | "command" | "planning"

interface BottomNavProps {
  activeScreen: Screen
  onNavigate: (screen: Screen) => void
}

const NAV_ITEMS: { id: Screen; label: string; icon: React.ElementType; badge?: number }[] = [
  { id: "reporter", label: "Reporter", icon: Home },
  { id: "command", label: "Command", icon: Shield, badge: 1 },
  { id: "planning", label: "Planning", icon: MapPin },
]

export function BottomNav({ activeScreen, onNavigate }: BottomNavProps) {
  return (
    <nav
      className="flex items-stretch border-t border-border bg-card"
      style={{ minHeight: 64 }}
      aria-label="Main navigation"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeScreen === item.id
        const Icon = item.icon
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className="flex-1 flex flex-col items-center justify-center gap-1 py-2 relative active:scale-95 transition-transform"
            aria-current={isActive ? "page" : undefined}
            aria-label={item.label}
          >
            {/* Active indicator pill */}
            {isActive && (
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                style={{ background: "var(--brand-blue)" }}
              />
            )}
            <div className="relative">
              <Icon
                className="w-5 h-5 transition-colors"
                style={{ color: isActive ? "var(--brand-blue-light)" : "var(--muted-foreground)" }}
              />
              {item.badge && !isActive && (
                <span
                  className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ background: "var(--danger)", fontSize: 9 }}
                >
                  {item.badge}
                </span>
              )}
            </div>
            <span
              className="text-xs font-medium transition-colors"
              style={{ color: isActive ? "var(--brand-blue-light)" : "var(--muted-foreground)" }}
            >
              {item.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
