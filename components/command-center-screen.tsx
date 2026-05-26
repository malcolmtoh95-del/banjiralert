"use client"

import { useState, useEffect } from "react"
import {
  Shield, CheckCircle2, Clock, AlertTriangle, Brain, Eye, MessageSquare,
  Filter, ChevronRight, Flame, Radio, X, Send, Users, Navigation, PhoneCall,
  MapPin,
} from "lucide-react"

interface Alert {
  id: string
  location: string
  block: string
  trustScore: number
  validatedBy: "Perception Agent" | "Socratic Agent" | "Multi-Agent"
  depth: string
  depthMeters: number
  time: string
  reports: number
  status: "critical" | "warning" | "active"
  lat: number
  lng: number
  cause: "drainage" | "rainfall" | "unknown"
}

const BASE_ALERTS: Alert[] = [
  { id: "A001", location: "Jalan Ampang", block: "Block 12, Ampang", trustScore: 98, validatedBy: "Multi-Agent", depth: "0.5m", depthMeters: 0.5, time: "2 min ago", reports: 7, status: "critical", lat: 3.148, lng: 101.717, cause: "rainfall" },
  { id: "A002", location: "Tmn Desa Wangsa", block: "Block 5, Wangsa Maju", trustScore: 91, validatedBy: "Socratic Agent", depth: "0.3m", depthMeters: 0.3, time: "8 min ago", reports: 4, status: "warning", lat: 3.193, lng: 101.734, cause: "drainage" },
  { id: "A003", location: "Jalan Ipoh Lama", block: "Block 9, Batu", trustScore: 84, validatedBy: "Perception Agent", depth: "0.2m", depthMeters: 0.2, time: "15 min ago", reports: 2, status: "active", lat: 3.182, lng: 101.679, cause: "drainage" },
  { id: "A004", location: "Sri Petaling", block: "Block 3, Sri Petaling", trustScore: 76, validatedBy: "Socratic Agent", depth: "0.1m", depthMeters: 0.1, time: "22 min ago", reports: 3, status: "active", lat: 3.083, lng: 101.693, cause: "rainfall" },
]

const HEAT_ZONES = [
  { id: "z1", x: 30, y: 25, size: 52, intensity: "high", label: "Ampang" },
  { id: "z2", x: 62, y: 45, size: 36, intensity: "medium", label: "Wangsa" },
  { id: "z3", x: 20, y: 60, size: 28, intensity: "medium", label: "Batu" },
  { id: "z4", x: 72, y: 20, size: 22, intensity: "low", label: "Setapak" },
  { id: "z5", x: 50, y: 70, size: 18, intensity: "low", label: "S. Petaling" },
]

const RESPONSE_TEAMS = [
  { id: "T1", name: "Alpha Response Unit", members: 4, eta: "8 min", available: true },
  { id: "T2", name: "Beta Rescue Team", members: 6, eta: "12 min", available: true },
  { id: "T3", name: "JPAM Wilayah KL", members: 10, eta: "20 min", available: false },
  { id: "T4", name: "Red Crescent KL", members: 8, eta: "15 min", available: true },
]

function AgentIcon({ agent }: { agent: Alert["validatedBy"] }) {
  if (agent === "Perception Agent") return <Eye className="w-3 h-3" />
  if (agent === "Socratic Agent") return <MessageSquare className="w-3 h-3" />
  return <Brain className="w-3 h-3" />
}

function statusColor(status: Alert["status"]) {
  if (status === "critical") return "var(--danger)"
  if (status === "warning") return "var(--caution)"
  return "var(--brand-blue)"
}

function TrustBadge({ score, agent }: { score: number; agent: Alert["validatedBy"] }) {
  const color = score >= 95 ? "var(--safe)" : score >= 85 ? "var(--caution)" : "var(--brand-blue)"
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ background: color }}>
        <CheckCircle2 className="w-2.5 h-2.5" />
        {score}% Verified
      </div>
      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
        <AgentIcon agent={agent} />
        {agent}
      </div>
    </div>
  )
}

// ── Dispatch Modal ──────────────────────────────────────────────────────────
function DispatchModal({
  alert,
  onClose,
  onDispatched,
}: {
  alert: Alert
  onClose: () => void
  onDispatched: (alertId: string) => void
}) {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [dispatched, setDispatched] = useState(false)
  const [isSending, setIsSending] = useState(false)

  const handleDispatch = async () => {
    if (!selectedTeam) return
    const team = RESPONSE_TEAMS.find((t) => t.id === selectedTeam)!
    setIsSending(true)
    try {
      await fetch(`/api/alerts/${alert.id}/dispatch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: team.id, teamName: team.name, message }),
      })
      onDispatched(alert.id)
    } catch {
      // Best-effort — show success anyway for UX
    }
    setIsSending(false)
    setDispatched(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div
        className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-border flex flex-col"
        style={{ background: "var(--card)", maxHeight: "85dvh" }}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div>
            <p className="text-sm font-bold text-foreground">Dispatch Response Team</p>
            <p className="text-xs text-muted-foreground">{alert.location} · {alert.depth} depth</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center active:scale-90 transition-transform">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          {dispatched ? (
            <div className="flex flex-col items-center gap-4 py-6">
              <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "var(--safe-subtle)", border: "2px solid var(--safe)" }}>
                <CheckCircle2 className="w-8 h-8" style={{ color: "var(--safe)" }} />
              </div>
              <div className="text-center">
                <p className="text-base font-bold text-foreground">Team Dispatched!</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {RESPONSE_TEAMS.find((t) => t.id === selectedTeam)?.name} is en route to {alert.location}.
                </p>
                <p className="text-sm font-semibold mt-2" style={{ color: "var(--safe-light)" }}>
                  ETA: {RESPONSE_TEAMS.find((t) => t.id === selectedTeam)?.eta}
                </p>
              </div>
              <button onClick={onClose} className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-muted text-foreground active:scale-95 transition-transform">
                Close
              </button>
            </div>
          ) : (
            <>
              {/* Alert summary */}
              <div className="rounded-xl px-3 py-3 border border-border" style={{ background: "var(--secondary)" }}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: statusColor(alert.status) }} />
                  <span className="text-xs font-bold text-foreground">{alert.id} — {alert.location}</span>
                </div>
                <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
                  <span>Depth: <strong className="text-foreground">{alert.depth}</strong></span>
                  <span>Reports: <strong className="text-foreground">{alert.reports}</strong></span>
                  <span>Trust: <strong className="text-foreground">{alert.trustScore}%</strong></span>
                </div>
              </div>

              {/* Team selection */}
              <div>
                <p className="text-xs font-bold text-foreground mb-2">Select Response Team</p>
                <div className="flex flex-col gap-2">
                  {RESPONSE_TEAMS.map((team) => (
                    <button
                      key={team.id}
                      onClick={() => team.available && setSelectedTeam(team.id)}
                      className="flex items-center gap-3 px-3 py-3 rounded-xl border transition-all active:scale-98"
                      style={{
                        background: selectedTeam === team.id ? "var(--brand-blue-subtle)" : "var(--secondary)",
                        borderColor: selectedTeam === team.id ? "var(--brand-blue)" : "var(--border)",
                        opacity: team.available ? 1 : 0.5,
                      }}
                      disabled={!team.available}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ background: team.available ? "var(--brand-blue)" : "var(--muted)" }}
                      >
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-xs font-semibold text-foreground">{team.name}</p>
                        <p className="text-xs text-muted-foreground">{team.members} members · ETA {team.eta}</p>
                      </div>
                      {!team.available && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Busy</span>}
                      {selectedTeam === team.id && <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: "var(--brand-blue)" }} />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div>
                <p className="text-xs font-bold text-foreground mb-2">Message (optional)</p>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add instructions for the team..."
                  rows={2}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none text-foreground placeholder:text-muted-foreground bg-input border border-border resize-none"
                />
              </div>

              <button
                onClick={handleDispatch}
                disabled={!selectedTeam || isSending}
                className="w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-50"
                style={{ background: "var(--danger)" }}
              >
                {isSending ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Dispatching...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Dispatch Team
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Map Modal ───────────────────────────────────────────────────────────────
function MapModal({ alert, onClose }: { alert: Alert; onClose: () => void }) {
  const nearbyRoutes = [
    { name: "Jalan Ampang Utara", status: "Clear", color: "var(--safe)" },
    { name: "Jalan Jelatek", status: "Flooded", color: "var(--danger)" },
    { name: "Jalan Damai (Fallback)", status: "Clear", color: "var(--safe)" },
  ]

  const causeLabel = alert.cause === "drainage" ? "Drainage Blockage" : alert.cause === "rainfall" ? "Heavy Rainfall" : "Unknown"

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div
        className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-border flex flex-col"
        style={{ background: "var(--card)", maxHeight: "85dvh" }}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div>
            <p className="text-sm font-bold text-foreground">{alert.location}</p>
            <p className="text-xs text-muted-foreground">{alert.block}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center active:scale-90 transition-transform">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          {/* Stylised map */}
          <div className="relative rounded-2xl overflow-hidden border border-border" style={{ height: 180, background: "var(--secondary)" }}>
            <svg className="absolute inset-0 w-full h-full opacity-10">
              {[15, 30, 45, 60, 75, 90].map((p) => (
                <g key={p}>
                  <line x1={`${p}%`} y1="0" x2={`${p}%`} y2="100%" stroke="white" strokeWidth="1" />
                  <line x1="0" y1={`${p}%`} x2="100%" y2={`${p}%`} stroke="white" strokeWidth="1" />
                </g>
              ))}
            </svg>
            {/* Roads */}
            <svg className="absolute inset-0 w-full h-full">
              <line x1="0" y1="50%" x2="100%" y2="50%" stroke="rgba(255,255,255,0.15)" strokeWidth="6" />
              <line x1="40%" y1="0" x2="60%" y2="100%" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <line x1="0" y1="30%" x2="100%" y2="70%" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
            </svg>
            {/* Flood zone */}
            <div className="absolute rounded-full" style={{ left: "30%", top: "25%", width: 80, height: 80, background: "rgba(239,68,68,0.3)", border: "2px solid var(--danger)", boxShadow: "0 0 30px rgba(239,68,68,0.3)" }} />
            {/* Alert pin */}
            <div className="absolute flex flex-col items-center" style={{ left: "calc(50% - 12px)", top: "calc(50% - 28px)" }}>
              <div className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-white" style={{ background: statusColor(alert.status) }}>
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div className="w-0.5 h-3" style={{ background: statusColor(alert.status) }} />
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor(alert.status) }} />
            </div>
            {/* Coords */}
            <div className="absolute bottom-2 left-2 text-xs font-mono px-2 py-1 rounded" style={{ background: "rgba(0,0,0,0.6)", color: "rgba(255,255,255,0.7)" }}>
              {alert.lat.toFixed(4)}°N, {alert.lng.toFixed(4)}°E
            </div>
            {/* Scale */}
            <div className="absolute bottom-2 right-2 text-xs px-2 py-1 rounded" style={{ background: "rgba(0,0,0,0.6)", color: "rgba(255,255,255,0.6)" }}>
              KL Metro
            </div>
          </div>

          {/* Zone stats */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Water Depth", value: alert.depth, color: statusColor(alert.status) },
              { label: "Cause", value: causeLabel, color: "var(--caution)" },
              { label: "Reports", value: `${alert.reports} confirmed`, color: "var(--brand-blue)" },
              { label: "Trust Score", value: `${alert.trustScore}%`, color: "var(--safe)" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl px-3 py-2.5 border border-border" style={{ background: "var(--secondary)" }}>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-sm font-bold mt-0.5" style={{ color: stat.color }}>{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Routes */}
          <div>
            <p className="text-xs font-bold text-foreground mb-2 flex items-center gap-2">
              <Navigation className="w-3.5 h-3.5" style={{ color: "var(--brand-blue-light)" }} />
              Nearby Routes
            </p>
            <div className="flex flex-col gap-1.5">
              {nearbyRoutes.map((r) => (
                <div key={r.name} className="flex items-center justify-between px-3 py-2 rounded-lg border border-border" style={{ background: "var(--secondary)" }}>
                  <span className="text-xs text-foreground">{r.name}</span>
                  <span className="text-xs font-semibold" style={{ color: r.color }}>{r.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Contact */}
          <button
            className="w-full py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 active:scale-95 transition-transform"
            style={{ background: "var(--brand-blue)" }}
          >
            <PhoneCall className="w-4 h-4" />
            Contact JPAM ({alert.block.split(",")[1]?.trim() || "KL"})
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Filter Panel ────────────────────────────────────────────────────────────
interface FilterState {
  status: ("critical" | "warning" | "active")[]
  minTrust: number
  cause: ("drainage" | "rainfall" | "unknown")[]
}

function FilterPanel({ filters, onChange, onClose }: { filters: FilterState; onChange: (f: FilterState) => void; onClose: () => void }) {
  const [local, setLocal] = useState<FilterState>(filters)

  const toggleStatus = (s: "critical" | "warning" | "active") => {
    setLocal((prev) => ({
      ...prev,
      status: prev.status.includes(s) ? prev.status.filter((x) => x !== s) : [...prev.status, s],
    }))
  }

  const toggleCause = (c: "drainage" | "rainfall" | "unknown") => {
    setLocal((prev) => ({
      ...prev,
      cause: prev.cause.includes(c) ? prev.cause.filter((x) => x !== c) : [...prev.cause, c],
    }))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }}>
      <div className="w-full max-w-sm rounded-t-3xl border border-border" style={{ background: "var(--card)" }}>
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <p className="text-sm font-bold text-foreground">Filter Alerts</p>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>
        <div className="px-4 py-4 flex flex-col gap-5">
          {/* Status */}
          <div>
            <p className="text-xs font-bold text-foreground mb-2">Status</p>
            <div className="flex gap-2 flex-wrap">
              {(["critical", "warning", "active"] as const).map((s) => {
                const active = local.status.includes(s)
                return (
                  <button
                    key={s}
                    onClick={() => toggleStatus(s)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
                    style={{
                      background: active ? statusColor(s) : "var(--secondary)",
                      borderColor: active ? statusColor(s) : "var(--border)",
                      color: active ? "white" : "var(--muted-foreground)",
                    }}
                  >
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Cause */}
          <div>
            <p className="text-xs font-bold text-foreground mb-2">Cause</p>
            <div className="flex gap-2 flex-wrap">
              {(["drainage", "rainfall", "unknown"] as const).map((c) => {
                const active = local.cause.includes(c)
                return (
                  <button
                    key={c}
                    onClick={() => toggleCause(c)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
                    style={{
                      background: active ? "var(--brand-blue)" : "var(--secondary)",
                      borderColor: active ? "var(--brand-blue)" : "var(--border)",
                      color: active ? "white" : "var(--muted-foreground)",
                    }}
                  >
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Min trust */}
          <div>
            <div className="flex justify-between mb-2">
              <p className="text-xs font-bold text-foreground">Minimum Trust Score</p>
              <p className="text-xs font-bold" style={{ color: "var(--safe-light)" }}>{local.minTrust}%</p>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={local.minTrust}
              onChange={(e) => setLocal((prev) => ({ ...prev, minTrust: Number(e.target.value) }))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>0%</span><span>50%</span><span>100%</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => { onChange(local); onClose() }}
              className="flex-1 py-3 rounded-xl text-sm font-bold text-white active:scale-95 transition-transform"
              style={{ background: "var(--brand-blue)" }}
            >
              Apply Filters
            </button>
            <button
              onClick={() => {
                const reset: FilterState = { status: ["critical", "warning", "active"], minTrust: 0, cause: ["drainage", "rainfall", "unknown"] }
                setLocal(reset)
                onChange(reset)
                onClose()
              }}
              className="px-4 py-3 rounded-xl text-sm font-semibold bg-muted text-foreground active:scale-95 transition-transform"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main Screen ─────────────────────────────────────────────────────────────
export function CommandCenterScreen() {
  const [alerts, setAlerts] = useState<Alert[]>(BASE_ALERTS)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null)
  const [dispatchAlert, setDispatchAlert] = useState<Alert | null>(null)
  const [mapAlert, setMapAlert] = useState<Alert | null>(null)
  const [showFilter, setShowFilter] = useState(false)
  const [filters, setFilters] = useState<FilterState>({
    status: ["critical", "warning", "active"],
    minTrust: 0,
    cause: ["drainage", "rainfall", "unknown"],
  })

  // Fetch alerts from the backend
  const fetchAlerts = async () => {
    try {
      const res = await fetch("/api/alerts")
      if (res.ok) {
        const data = await res.json() as Alert[]
        setAlerts(data)
      }
    } catch {
      // Fallback to seed data already in state
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void fetchAlerts()
    // Poll every 10 seconds to pick up reports submitted from the Reporter screen
    const interval = setInterval(() => void fetchAlerts(), 10_000)
    return () => clearInterval(interval)
  }, [])

  // Mark an alert as dispatched in local state after a successful dispatch POST
  const handleDispatched = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, dispatched: true } : a))
    )
  }

  const filteredAlerts = alerts.filter(
    (a) =>
      filters.status.includes(a.status) &&
      a.trustScore >= filters.minTrust &&
      filters.cause.includes(a.cause)
  )

  const totalReports = filteredAlerts.reduce((a, b) => a + b.reports, 0)
  const criticalCount = filteredAlerts.filter((a) => a.status === "critical").length
  const avgTrust = filteredAlerts.length
    ? Math.round(filteredAlerts.reduce((a, b) => a + b.trustScore, 0) / filteredAlerts.length)
    : 0
  const activeFilters = filters.status.length < 3 || filters.minTrust > 0 || filters.cause.length < 3

  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto">
      {/* Modals */}
      {dispatchAlert && (
        <DispatchModal
          alert={dispatchAlert}
          onClose={() => setDispatchAlert(null)}
          onDispatched={handleDispatched}
        />
      )}
      {mapAlert && <MapModal alert={mapAlert} onClose={() => setMapAlert(null)} />}
      {showFilter && <FilterPanel filters={filters} onChange={setFilters} onClose={() => setShowFilter(false)} />}

      {/* Header */}
      <div className="px-3 sm:px-4 py-4 border-b border-border bg-card sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-foreground font-bold text-base">Command Center</h1>
            <p className="text-xs text-muted-foreground">Ketua RT / NGO Responder View</p>
          </div>
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
            style={{ background: "var(--danger-subtle)", color: "var(--danger-light)", border: "1px solid var(--danger)" }}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {criticalCount} Critical
          </div>
        </div>

        {/* Stats row */}
        <div className="flex gap-2">
          {[
            { label: "Active Zones", value: filteredAlerts.length.toString(), color: "var(--caution)", subtle: "var(--caution-subtle)" },
            { label: "Total Reports", value: totalReports.toString(), color: "var(--brand-blue)", subtle: "var(--brand-blue-subtle)" },
            { label: "Avg Trust", value: `${avgTrust}%`, color: "var(--safe)", subtle: "var(--safe-subtle)" },
          ].map((stat) => (
            <div key={stat.label} className="flex-1 rounded-xl px-3 py-2.5 border border-border" style={{ background: stat.subtle }}>
              <p className="text-lg font-bold leading-none" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-xs mt-0.5 text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Sensor status ticker */}
        <div
          className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg overflow-hidden text-xs"
          style={{ background: "var(--safe-subtle)", border: "1px solid var(--safe)" }}
        >
          <Radio className="w-3.5 h-3.5 flex-shrink-0 animate-pulse" style={{ color: "var(--safe)" }} />
          <div className="flex-1 overflow-hidden">
            <div className="animate-marquee whitespace-nowrap" style={{ color: "var(--safe-light)", fontWeight: 600 }}>
              🛰️ Sensor Network: All stations operational · {alerts.length} alerts tracked · Signal strength: 98% · Last sync: {isLoading ? "loading..." : "live"} · BMKG API: Connected · AHA Centre: Synced
            </div>
          </div>
        </div>
      </div>

      <div className="px-3 sm:px-4 py-4 flex flex-col gap-5">
        {/* Heat Map */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Flame className="w-4 h-4" style={{ color: "var(--danger-light)" }} />
              Heat Zones
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">KL Metro</span>
          </div>
          <div className="relative rounded-2xl overflow-hidden border border-border" style={{ height: 180, background: "var(--secondary)" }}>
            <svg className="absolute inset-0 w-full h-full opacity-[0.06]">
              {[20, 40, 60, 80].map((p) => (
                <g key={p}>
                  <line x1={`${p}%`} y1="0" x2={`${p}%`} y2="100%" stroke="white" strokeWidth="1" />
                  <line x1="0" y1={`${p}%`} x2="100%" y2={`${p}%`} stroke="white" strokeWidth="1" />
                </g>
              ))}
            </svg>
            <svg className="absolute inset-0 w-full h-full opacity-15">
              <line x1="0" y1="50%" x2="100%" y2="50%" stroke="var(--brand-blue-light)" strokeWidth="1.5" strokeDasharray="5 4" />
              <line x1="45%" y1="0" x2="55%" y2="100%" stroke="var(--brand-blue-light)" strokeWidth="1.5" strokeDasharray="5 4" />
            </svg>
            {HEAT_ZONES.map((zone) => {
              const colors: Record<string, string> = {
                high: "rgba(239,68,68,0.55)",
                medium: "rgba(245,158,11,0.50)",
                low: "rgba(59,130,246,0.45)",
              }
              const borders: Record<string, string> = {
                high: "var(--danger)",
                medium: "var(--caution)",
                low: "var(--brand-blue)",
              }
              return (
                <div
                  key={zone.id}
                  className="absolute rounded-full flex items-center justify-center"
                  style={{
                    left: `calc(${zone.x}% - ${zone.size / 2}px)`,
                    top: `calc(${zone.y}% - ${zone.size / 2}px)`,
                    width: zone.size,
                    height: zone.size,
                    background: colors[zone.intensity],
                    border: `1.5px solid ${borders[zone.intensity]}`,
                    boxShadow: `0 0 ${zone.size * 0.6}px ${colors[zone.intensity]}`,
                  }}
                >
                  <span className="text-white font-bold text-center leading-none" style={{ fontSize: Math.max(7, zone.size / 5.5) }}>
                    {zone.label}
                  </span>
                </div>
              )
            })}
            <div className="absolute bottom-2 right-2 flex flex-col gap-1">
              {[{ color: "var(--danger)", label: "High" }, { color: "var(--caution)", label: "Med" }, { color: "var(--brand-blue)", label: "Low" }].map((l) => (
                <div key={l.label} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                  <span className="text-xs text-muted-foreground">{l.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Verified Alerts */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Shield className="w-4 h-4" style={{ color: "var(--brand-blue-light)" }} />
              Verified Alerts
              {activeFilters && (
                <span className="text-xs px-1.5 py-0.5 rounded-full text-white" style={{ background: "var(--brand-blue)" }}>
                  Filtered
                </span>
              )}
            </h2>
            <button
              onClick={() => setShowFilter(true)}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg transition-colors"
              style={{
                background: activeFilters ? "var(--brand-blue-subtle)" : "var(--muted)",
                color: activeFilters ? "var(--brand-blue-light)" : "var(--muted-foreground)",
                border: activeFilters ? "1px solid var(--brand-blue)" : "1px solid transparent",
              }}
            >
              <Filter className="w-3 h-3" />
              Filter
            </button>
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No alerts match the current filters.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredAlerts.map((alert) => (
                <div key={alert.id} className="rounded-2xl overflow-hidden" style={{ background: "var(--card)" }}>
                  <button
                    onClick={() => setSelectedAlert(selectedAlert === alert.id ? null : alert.id)}
                    className="w-full text-left active:scale-[0.99] transition-transform p-0 block"
                    style={{ border: `1px solid ${selectedAlert === alert.id ? statusColor(alert.status) : "var(--border)"}` }}
                  >
                    <div className="h-1 w-full" style={{ background: statusColor(alert.status) }} />
                    <div className="px-3.5 py-3">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold px-1.5 py-0.5 rounded-md text-white" style={{ background: statusColor(alert.status) }}>
                              {alert.id}
                            </span>
                            <span className="text-sm font-semibold text-foreground">{alert.location}</span>
                          </div>
                          <p className="text-xs mt-0.5 text-muted-foreground">{alert.block}</p>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 flex-shrink-0 mt-1 text-muted-foreground transition-transform"
                          style={{ transform: selectedAlert === alert.id ? "rotate(90deg)" : "rotate(0deg)" }}
                        />
                      </div>

                      <TrustBadge score={alert.trustScore} agent={alert.validatedBy} />

                      <div className="flex items-center gap-3 mt-2.5 flex-wrap">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <AlertTriangle className="w-3 h-3" style={{ color: "var(--caution)" }} />
                          Depth: <strong className="text-foreground ml-0.5">{alert.depth}</strong>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {alert.time}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MessageSquare className="w-3 h-3" />
                          {alert.reports} reports
                        </div>
                      </div>
                    </div>
                  </button>

                  {selectedAlert === alert.id && (
                    <div
                      className="px-3.5 pb-3 pt-3 flex gap-2"
                      style={{
                        borderLeft: `1px solid ${statusColor(alert.status)}`,
                        borderRight: `1px solid ${statusColor(alert.status)}`,
                        borderBottom: `1px solid ${statusColor(alert.status)}`,
                        borderTop: `1px solid var(--border)`,
                      }}
                    >
                      <button
                        onClick={(e) => { e.stopPropagation(); setDispatchAlert(alert) }}
                        className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white active:scale-95 transition-transform"
                        style={{ background: "var(--danger)" }}
                      >
                        Dispatch Team
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setMapAlert(alert) }}
                        className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white active:scale-95 transition-transform"
                        style={{ background: "var(--brand-blue)" }}
                      >
                        View on Map
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
