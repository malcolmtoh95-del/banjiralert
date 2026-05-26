import fs from "fs"
import path from "path"

// ---------------------------------------------------------------------------
// File-backed persistence helpers
// Only used in local development — Vercel's filesystem is read-only so all
// writes are silently skipped in production. In-memory state still works for
// the lifetime of each serverless function container (fine for a prototype).
// ---------------------------------------------------------------------------

const IS_DEV = process.env.NODE_ENV !== "production"
const DATA_DIR = path.join(process.cwd(), "data")

function ensureDataDir() {
  if (!IS_DEV) return
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
}

function readJson<T>(filename: string, defaultVal: T): T {
  if (!IS_DEV) return defaultVal
  try {
    ensureDataDir()
    const fp = path.join(DATA_DIR, filename)
    if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf8")) as T
  } catch {}
  return defaultVal
}

function writeJson(filename: string, data: unknown) {
  if (!IS_DEV) return
  try {
    ensureDataDir()
    fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2))
  } catch {}
}

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export interface Report {
  id: string
  text: string
  location: string
  coords: string
  depth: string
  depthMeters: number
  cause: "drainage" | "rainfall" | "unknown"
  language: string
  timestamp: string
  alertId: string
  trustScore: number
}

export interface Alert {
  id: string
  location: string
  block: string
  trustScore: number
  validatedBy: "Perception Agent" | "Socratic Agent" | "Multi-Agent"
  depth: string
  depthMeters: number
  reports: number
  status: "critical" | "warning" | "active"
  cause: "drainage" | "rainfall" | "unknown"
  lat: number
  lng: number
  dispatched: boolean
  dispatchedTeam?: string
  dispatchedAt?: string
  createdAt: string
}

export interface Dispatch {
  id: string
  alertId: string
  teamId: string
  teamName: string
  message?: string
  timestamp: string
}

export interface SafeStatus {
  id: string
  location: string
  timestamp: string
}

// ---------------------------------------------------------------------------
// Seed data (used when the JSON files don't exist yet)
// ---------------------------------------------------------------------------

const SEED_ALERTS: Alert[] = [
  {
    id: "A001", location: "Jalan Ampang", block: "Block 12, Ampang",
    trustScore: 98, validatedBy: "Multi-Agent",
    depth: "0.5m", depthMeters: 0.5, reports: 7, status: "critical",
    cause: "rainfall", lat: 3.148, lng: 101.717,
    dispatched: false, createdAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  },
  {
    id: "A002", location: "Tmn Desa Wangsa", block: "Block 5, Wangsa Maju",
    trustScore: 91, validatedBy: "Socratic Agent",
    depth: "0.3m", depthMeters: 0.3, reports: 4, status: "warning",
    cause: "drainage", lat: 3.193, lng: 101.734,
    dispatched: false, createdAt: new Date(Date.now() - 8 * 60_000).toISOString(),
  },
  {
    id: "A003", location: "Jalan Ipoh Lama", block: "Block 9, Batu",
    trustScore: 84, validatedBy: "Perception Agent",
    depth: "0.2m", depthMeters: 0.2, reports: 2, status: "active",
    cause: "drainage", lat: 3.182, lng: 101.679,
    dispatched: false, createdAt: new Date(Date.now() - 15 * 60_000).toISOString(),
  },
  {
    id: "A004", location: "Sri Petaling", block: "Block 3, Sri Petaling",
    trustScore: 76, validatedBy: "Socratic Agent",
    depth: "0.1m", depthMeters: 0.1, reports: 3, status: "active",
    cause: "rainfall", lat: 3.083, lng: 101.693,
    dispatched: false, createdAt: new Date(Date.now() - 22 * 60_000).toISOString(),
  },
]

// ---------------------------------------------------------------------------
// In-memory state (initialised from JSON files, falls back to seed)
// ---------------------------------------------------------------------------

let alerts: Alert[] = readJson<Alert[]>("alerts.json", [])
let reports: Report[] = readJson<Report[]>("reports.json", [])
let dispatches: Dispatch[] = readJson<Dispatch[]>("dispatches.json", [])
let safeStatuses: SafeStatus[] = readJson<SafeStatus[]>("safe.json", [])

// First run: seed alerts
if (alerts.length === 0) {
  alerts = SEED_ALERTS.map((a) => ({ ...a }))
  writeJson("alerts.json", alerts)
}

// ---------------------------------------------------------------------------
// Store API
// ---------------------------------------------------------------------------

function nextAlertId() {
  const maxNum = alerts.reduce((max, a) => {
    const n = parseInt(a.id.replace("A", ""), 10)
    return isNaN(n) ? max : Math.max(max, n)
  }, 0)
  return `A${String(maxNum + 1).padStart(3, "0")}`
}

export const store = {
  // ── Reports ──────────────────────────────────────────────────────────────
  getReports: (): Report[] => [...reports],

  addReport: (report: Report): Report => {
    reports.push(report)
    writeJson("reports.json", reports)
    return report
  },

  // ── Alerts ───────────────────────────────────────────────────────────────
  getAlerts: (): Alert[] => [...alerts],

  updateAlert: (id: string, update: Partial<Alert>): Alert | null => {
    const idx = alerts.findIndex((a) => a.id === id)
    if (idx === -1) return null
    alerts[idx] = { ...alerts[idx], ...update }
    writeJson("alerts.json", alerts)
    return { ...alerts[idx] }
  },

  /**
   * If a matching alert already exists for this location, bump its report
   * count and update depth/status. Otherwise create a new alert.
   */
  upsertAlert: (
    location: string,
    block: string,
    cause: Alert["cause"],
    depthMeters: number,
    lat: number,
    lng: number,
  ): { alert: Alert; isNew: boolean } => {
    const keyword = location.toLowerCase().split(" ")[0]
    const existing = alerts.find((a) => a.location.toLowerCase().includes(keyword))

    if (existing) {
      const newDepth = Math.max(existing.depthMeters, depthMeters)
      const newReports = existing.reports + 1
      const newStatus: Alert["status"] =
        newDepth >= 0.5 ? "critical" : newDepth >= 0.3 ? "warning" : "active"
      const updated = store.updateAlert(existing.id, {
        reports: newReports,
        depthMeters: newDepth,
        depth: `${newDepth.toFixed(1)}m`,
        status: newStatus,
      })!
      return { alert: updated, isNew: false }
    }

    const trustScore = Math.min(98, Math.floor(75 + Math.random() * 20))
    const validatedBy: Alert["validatedBy"] =
      cause !== "unknown" ? "Socratic Agent" : "Perception Agent"
    const status: Alert["status"] =
      depthMeters >= 0.5 ? "critical" : depthMeters >= 0.3 ? "warning" : "active"

    const newAlert: Alert = {
      id: nextAlertId(),
      location,
      block,
      trustScore,
      validatedBy,
      depth: `${depthMeters.toFixed(1)}m`,
      depthMeters,
      reports: 1,
      status,
      cause,
      lat,
      lng,
      dispatched: false,
      createdAt: new Date().toISOString(),
    }

    alerts.unshift(newAlert)
    writeJson("alerts.json", alerts)
    return { alert: { ...newAlert }, isNew: true }
  },

  // ── Dispatches ───────────────────────────────────────────────────────────
  getDispatches: (): Dispatch[] => [...dispatches],

  addDispatch: (dispatch: Dispatch): Dispatch => {
    dispatches.push(dispatch)
    writeJson("dispatches.json", dispatches)
    store.updateAlert(dispatch.alertId, {
      dispatched: true,
      dispatchedTeam: dispatch.teamName,
      dispatchedAt: dispatch.timestamp,
    })
    return dispatch
  },

  // ── Safe statuses ────────────────────────────────────────────────────────
  getSafeStatuses: (): SafeStatus[] => [...safeStatuses],

  addSafeStatus: (s: SafeStatus): SafeStatus => {
    safeStatuses.push(s)
    writeJson("safe.json", safeStatuses)
    return s
  },
}
