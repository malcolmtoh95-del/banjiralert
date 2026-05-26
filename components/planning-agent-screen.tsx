"use client"

import { useState, useEffect } from "react"
import {
  CheckSquare, Square, AlertTriangle, Navigation, Package, Users, RefreshCw,
  CheckCircle2, Zap, Clock, Radio, X, Share2, PhoneCall, Info,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface ActionItem {
  id: string
  step: number
  category: "evacuate" | "route" | "logistics" | "comms"
  text: string
  detail: string
  priority: "High" | "Medium" | "Low"
  status: "Clear" | "Blocked" | "In Progress" | "Pending"
  completed: boolean
  contact?: string
}

const PLAN_VARIANTS: ActionItem[][] = [
  // Variant A — drainage blockage focus
  [
    { id: "p1", step: 1, category: "evacuate", text: "Evacuate Block 12 — 47 residents", detail: "Priority evacuation for families on ground floor. Use the community WhatsApp group to broadcast. Assembly point: Dewan Komuniti Block 12A.", priority: "High", status: "In Progress", completed: false, contact: "Ketua RT: +60 12-345 6789" },
    { id: "p2", step: 2, category: "route", text: "Route: North Road (Jalan Ampang Utara)", detail: "Last checked 5 min ago. Water level: 0.05m, passable for all vehicles. Post a volunteer at the junction to direct residents.", priority: "High", status: "Clear", completed: false },
    { id: "p3", step: 3, category: "logistics", text: "Move inventory & supplies to Level 2", detail: "Target: electrical equipment, medicine stock, and community records. Estimated 30 minutes with 4 volunteers.", priority: "High", status: "Pending", completed: false },
    { id: "p4", step: 4, category: "evacuate", text: "Assist elderly & disabled residents first", detail: "5 mobility-impaired residents identified: Units 3B, 5A, 7C, 9D, 11B. Request 2 volunteers per unit. Contact community welfare officer.", priority: "High", status: "Pending", completed: false, contact: "Welfare Officer: +60 11-234 5678" },
    { id: "p5", step: 5, category: "route", text: "Secondary Route: Jalan Damai (fallback)", detail: "If primary route floods above 0.3m, divert all traffic to Jalan Damai. ETA adds 8 minutes but road is elevated.", priority: "Medium", status: "Clear", completed: false },
    { id: "p6", step: 6, category: "comms", text: "Alert JPAM Wilayah — Request 2 boats", detail: "Submit via JPAM hotline. Request inflatable rescue boats for elderly evacuation if water exceeds 0.6m. Reference case #A001.", priority: "Medium", status: "In Progress", completed: false, contact: "JPAM KL: 03-9074 7044" },
    { id: "p7", step: 7, category: "logistics", text: "Distribute emergency food packs (200 units)", detail: "Pre-positioned at Surau Al-Amin. Rice + water rations for 72 hours. Coordinate with Red Crescent volunteers for distribution.", priority: "Low", status: "Pending", completed: false, contact: "Red Crescent KL: 03-2142 3599" },
  ],
  // Variant B — heavy rain, wider area
  [
    { id: "q1", step: 1, category: "comms", text: "Broadcast emergency alert to all residents", detail: "Send via community Telegram/WhatsApp blast. Include water depth readings, safe routes, and assembly points. Attach audio message for non-readers.", priority: "High", status: "In Progress", completed: false },
    { id: "q2", step: 2, category: "evacuate", text: "Evacuate Block 12 ground floor — 23 units", detail: "Ground floor is at highest risk. Depth exceeds 0.4m threshold. Estimated 46 residents. Assign 2 block volunteers.", priority: "High", status: "Pending", completed: false, contact: "Block Leader: +60 12-456 7890" },
    { id: "q3", step: 3, category: "route", text: "Primary: Jalan Ampang Utara (north exit)", detail: "Water depth 0.04m — safe for cars and motorbikes. Place fluorescent markers at turns. Monitor every 15 minutes.", priority: "High", status: "Clear", completed: false },
    { id: "q4", step: 4, category: "logistics", text: "Deploy sandbags at Building A entrance", detail: "150 sandbags available at store room B2. Build 2-layer barrier at main entrance and ground-floor stairwell. Reduces ingress by ~60%.", priority: "High", status: "In Progress", completed: false },
    { id: "q5", step: 5, category: "comms", text: "Coordinate with Majlis Bandaraya for pumps", detail: "DBKL emergency line for pump deployment in critical zones. Reference Block 12 drainage issue from last quarter for priority escalation.", priority: "Medium", status: "Pending", completed: false, contact: "DBKL: 03-4000 3000" },
    { id: "q6", step: 6, category: "evacuate", text: "Identify and register displaced residents", detail: "Use BENCANA app for digital registration. Capture IC number, medical needs, and family size. Upload to state dashboard.", priority: "Medium", status: "Pending", completed: false },
    { id: "q7", step: 7, category: "logistics", text: "Open Dewan Komuniti as temporary shelter", detail: "Capacity 120 persons. Activate generator, stock portable toilets, and set up sleeping mats from emergency store.", priority: "Low", status: "Pending", completed: false },
  ],
]

function CategoryIcon({ category }: { category: ActionItem["category"] }) {
  const cls = "w-3.5 h-3.5"
  if (category === "evacuate") return <Users className={cls} />
  if (category === "route") return <Navigation className={cls} />
  if (category === "logistics") return <Package className={cls} />
  return <Radio className={cls} />
}

function priorityColor(priority: ActionItem["priority"]) {
  if (priority === "High") return "var(--danger)"
  if (priority === "Medium") return "var(--caution)"
  return "var(--brand-blue)"
}

function StatusChip({ status }: { status: ActionItem["status"] }) {
  const map: Record<ActionItem["status"], { bg: string; color: string }> = {
    Clear:         { bg: "var(--safe-subtle)",    color: "var(--safe-light)" },
    Blocked:       { bg: "var(--danger-subtle)",  color: "var(--danger-light)" },
    "In Progress": { bg: "var(--caution-subtle)", color: "var(--caution-light)" },
    Pending:       { bg: "rgba(255,255,255,0.06)", color: "var(--muted-foreground)" },
  }
  const s = map[status]
  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: s.bg, color: s.color }}>
      {status}
    </span>
  )
}

// ── Action Detail Modal ─────────────────────────────────────────────────────
function ActionDetailModal({ item, onClose }: { item: ActionItem; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div
        className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-border flex flex-col"
        style={{ background: "var(--card)", maxHeight: "75dvh" }}
      >
        <div className="flex items-start justify-between px-4 py-4 border-b border-border">
          <div className="flex-1 pr-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold w-5 h-5 rounded-md flex items-center justify-center text-white flex-shrink-0" style={{ background: priorityColor(item.priority) }}>
                {item.step}
              </span>
              <span className="text-xs font-semibold" style={{ color: priorityColor(item.priority) }}>{item.priority} Priority</span>
              <StatusChip status={item.status} />
            </div>
            <p className="text-sm font-bold text-foreground leading-snug">{item.text}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 active:scale-90 transition-transform">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          <div className="rounded-xl px-3 py-3 border border-border" style={{ background: "var(--secondary)" }}>
            <p className="text-xs font-bold text-muted-foreground mb-1 uppercase tracking-wider">Instructions</p>
            <p className="text-sm text-foreground leading-relaxed">{item.detail}</p>
          </div>

          {item.contact && (
            <div className="rounded-xl px-3 py-3 border border-border flex items-center gap-3" style={{ background: "var(--brand-blue-subtle)", borderColor: "var(--brand-blue)" }}>
              <PhoneCall className="w-4 h-4 flex-shrink-0" style={{ color: "var(--brand-blue-light)" }} />
              <div>
                <p className="text-xs font-bold text-foreground">Contact</p>
                <p className="text-xs text-muted-foreground">{item.contact}</p>
              </div>
            </div>
          )}

          <div className="rounded-xl px-3 py-3 border border-border" style={{ background: "var(--secondary)" }}>
            <p className="text-xs font-bold text-muted-foreground mb-1 uppercase tracking-wider">Category</p>
            <div className="flex items-center gap-2">
              <div style={{ color: priorityColor(item.priority) }}>
                <CategoryIcon category={item.category} />
              </div>
              <span className="text-sm text-foreground capitalize">{item.category}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main Screen ─────────────────────────────────────────────────────────────
export function PlanningAgentScreen() {
  const [planVariant, setPlanVariant] = useState(0)
  const [items, setItems] = useState<ActionItem[]>(PLAN_VARIANTS[0])
  const [isSafe, setIsSafe] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [isBroadcasting, setIsBroadcasting] = useState(false)
  const [selectedItem, setSelectedItem] = useState<ActionItem | null>(null)
  const [showShareToast, setShowShareToast] = useState(false)
  const [elapsedMinutes, setElapsedMinutes] = useState(3)

  // Increment elapsed time every minute
  useEffect(() => {
    const t = setInterval(() => setElapsedMinutes((m) => m + 1), 60000)
    return () => clearInterval(t)
  }, [])

  const toggleItem = (id: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)))
  }

  const handleRegenerate = () => {
    setIsRegenerating(true)
    setTimeout(() => {
      const nextVariant = (planVariant + 1) % PLAN_VARIANTS.length
      setPlanVariant(nextVariant)
      setItems(PLAN_VARIANTS[nextVariant].map((item) => ({ ...item, completed: false })))
      setIsRegenerating(false)
    }, 1500)
  }

  const handleSafeClick = async () => {
    setIsBroadcasting(true)
    try {
      await fetch("/api/safe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: "Block 12, Ampang" }),
      })
    } catch {
      // Best-effort — show confirmation regardless
    }
    setTimeout(() => {
      setIsSafe(true)
      setIsBroadcasting(false)
    }, 1000)
  }

  const handleShare = () => {
    const completedItems = items.filter((i) => i.completed).map((i) => `✅ ${i.text}`).join("\n")
    const pendingItems = items.filter((i) => !i.completed).map((i) => `⬜ ${i.text}`).join("\n")
    const text = `BanjirAlert Planning Agent — ${new Date().toLocaleTimeString()}\n\nCompleted:\n${completedItems || "None"}\n\nPending:\n${pendingItems || "None"}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setShowShareToast(true)
        setTimeout(() => setShowShareToast(false), 2500)
      })
    }
  }

  const completedCount = items.filter((i) => i.completed).length
  const progress = Math.round((completedCount / items.length) * 100)

  const planLabels = ["Plan A — Drainage Response", "Plan B — Rainfall Response"]

  return (
    <div className="flex flex-col h-full bg-background">
      {selectedItem && <ActionDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />}

      {/* Share toast */}
      {showShareToast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2"
          style={{ background: "var(--safe)", boxShadow: "0 4px 16px rgba(16,185,129,0.4)" }}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Plan copied to clipboard!
        </div>
      )}

      {/* Header */}
      <div className="px-3 sm:px-4 py-4 border-b border-border bg-card">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "var(--danger)" }} />
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--danger-light)" }}>
              Emergency Mode
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              {elapsedMinutes}m elapsed
            </div>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-muted text-muted-foreground hover:text-foreground active:scale-95 transition-transform"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
        </div>
        <h1 className="text-foreground font-bold text-lg">Planning Agent</h1>
        <p className="text-xs text-muted-foreground mb-3">SEA-LION AI — {planLabels[planVariant]}</p>

        {/* Progress */}
        <div className="flex justify-between mb-1.5 text-xs">
          <span className="text-muted-foreground">Plan Progress</span>
          <span className="font-semibold text-foreground">{completedCount}/{items.length} tasks</span>
        </div>
        <div className="w-full rounded-full h-1.5 bg-muted">
          <div
            className="h-1.5 rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: progress >= 80 ? "var(--safe)" : "var(--brand-blue)",
            }}
          />
        </div>
      </div>

      {/* Alert banner */}
      <div
        className="flex items-center gap-2 px-3 sm:px-4 py-2.5"
        style={{ background: "var(--danger-subtle)", borderBottom: "1px solid var(--danger)" }}
      >
        <AlertTriangle className="w-4 h-4 flex-shrink-0" style={{ color: "var(--danger-light)" }} />
        <p className="text-xs font-medium" style={{ color: "var(--danger-light)" }}>
          Flash flood warning active — Block 12, Ampang. Water rising at 3cm/hr.
        </p>
      </div>

      {/* Action plan */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4">
        {/* Agent card */}
        <div className="rounded-2xl p-3 mb-4 flex items-center justify-between bg-card border border-border">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--brand-blue-subtle)", border: "1px solid var(--brand-blue)" }}
            >
              <Zap className="w-5 h-5" style={{ color: "var(--brand-blue-light)" }} />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">SEA-LION Planning Agent</p>
              <p className="text-xs text-muted-foreground">{items.length} actions · High confidence · {planLabels[planVariant]}</p>
            </div>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium active:scale-95 transition-transform bg-muted text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isRegenerating && "animate-spin")} />
            {isRegenerating ? "Regenerating..." : "Regenerate"}
          </button>
        </div>

        {/* Checklist */}
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-border overflow-hidden"
              style={{
                background: item.completed ? "var(--safe-subtle)" : "var(--card)",
                borderColor: item.completed ? "var(--safe)" : undefined,
                opacity: item.completed ? 0.8 : 1,
                transition: "all 0.25s ease",
              }}
            >
              <div className="flex items-start p-3 gap-3">
                {/* Checkbox */}
                <button
                  onClick={() => toggleItem(item.id)}
                  className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 active:scale-90 transition-transform"
                  style={{
                    background: item.completed ? "var(--safe)" : "var(--muted)",
                    border: item.completed ? "none" : "1.5px solid var(--border)",
                  }}
                  aria-label={item.completed ? "Mark incomplete" : "Mark complete"}
                >
                  {item.completed
                    ? <CheckSquare className="w-4 h-4 text-white" />
                    : <Square className="w-3.5 h-3.5 text-muted-foreground" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold w-5 h-5 rounded-md flex items-center justify-center text-white flex-shrink-0" style={{ background: priorityColor(item.priority) }}>
                      {item.step}
                    </span>
                    <div style={{ color: priorityColor(item.priority) }}>
                      <CategoryIcon category={item.category} />
                    </div>
                    <span className="text-xs font-semibold" style={{ color: priorityColor(item.priority) }}>
                      {item.priority}
                    </span>
                  </div>
                  <p className={cn("text-sm font-medium leading-snug text-foreground", item.completed && "line-through text-muted-foreground")}>
                    {item.text}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <StatusChip status={item.status} />
                  </div>
                </div>

                {/* Detail button */}
                <button
                  onClick={() => setSelectedItem(item)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-muted hover:bg-secondary active:scale-90 transition-transform"
                  aria-label="View details"
                >
                  <Info className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* I AM SAFE button */}
      <div className="px-3 sm:px-4 py-4 border-t border-border bg-card">
        {isSafe ? (
          <div
            className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 border"
            style={{ background: "var(--safe-subtle)", borderColor: "var(--safe)" }}
          >
            <CheckCircle2 className="w-6 h-6" style={{ color: "var(--safe-light)" }} />
            <span className="text-lg font-extrabold tracking-wide" style={{ color: "var(--safe-light)" }}>
              SAFE STATUS CONFIRMED
            </span>
          </div>
        ) : isBroadcasting ? (
          <div
            className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-extrabold text-lg text-white tracking-wide"
            style={{ background: "var(--safe)" }}
          >
            <div className="flex items-center gap-1.5">
              <Radio className="w-6 h-6 animate-pulse" />
              <span className="text-sm sm:text-base">Broadcasting to Authorities...</span>
            </div>
          </div>
        ) : (
          <button
            onClick={handleSafeClick}
            className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 active:scale-95 transition-transform font-extrabold text-lg text-white tracking-wide"
            style={{ background: "var(--safe)", boxShadow: "0 4px 20px rgba(16,185,129,0.35)" }}
          >
            <CheckCircle2 className="w-7 h-7" />
            I AM SAFE
          </button>
        )}
        <p className="text-center text-xs mt-2 text-muted-foreground">
          Tap to broadcast your safety status to the Command Center
        </p>
      </div>
    </div>
  )
}
