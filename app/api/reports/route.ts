import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/store"

// ---------------------------------------------------------------------------
// Hardcoded "AI" analysis — parses the report text to extract depth & cause
// ---------------------------------------------------------------------------

const LOCATION_POOL = [
  { location: "Jalan Ampang",    block: "Block 7, Ampang",          lat: 3.150, lng: 101.720 },
  { location: "Wangsa Maju",     block: "Block 2, Wangsa Maju",     lat: 3.195, lng: 101.738 },
  { location: "Cheras",          block: "Block 14, Cheras",         lat: 3.091, lng: 101.730 },
  { location: "Bangsar",         block: "Block 6, Bangsar",         lat: 3.130, lng: 101.678 },
  { location: "Kepong",          block: "Block 8, Kepong",          lat: 3.209, lng: 101.637 },
  { location: "Setapak",         block: "Block 3, Setapak",         lat: 3.200, lng: 101.713 },
]

function analyseText(text: string) {
  const lower = text.toLowerCase()

  // Cause detection
  let cause: "drainage" | "rainfall" | "unknown" = "unknown"
  if (
    lower.includes("block") || lower.includes("drain") ||
    lower.includes("sumbat") || lower.includes("longkang") ||
    lower.includes("อุดตัน") || lower.includes("tersumbat")
  ) {
    cause = "drainage"
  } else if (
    lower.includes("rain") || lower.includes("hujan") ||
    lower.includes("ฝน") || lower.includes("lebat")
  ) {
    cause = "rainfall"
  }

  // Depth detection — prefer explicit metres, then body-level keywords
  let depthMeters = parseFloat((Math.random() * 0.4 + 0.2).toFixed(2))
  const metreMatch = text.match(/(\d+\.?\d*)\s*m(?:eter|etre)?s?\b/i)
  if (metreMatch) {
    depthMeters = Math.min(2.0, parseFloat(metreMatch[1]))
  } else if (lower.includes("waist") || lower.includes("pinggang")) {
    depthMeters = 0.9
  } else if (lower.includes("knee") || lower.includes("lutut")) {
    depthMeters = 0.5
  } else if (lower.includes("ankle") || lower.includes("buku lali")) {
    depthMeters = 0.2
  }

  // Trust score scales with amount of detail provided
  const words = text.trim().split(/\s+/).length
  const trustScore = Math.min(98, Math.floor(68 + Math.min(words * 2, 25) + Math.random() * 8))

  const locSeed = LOCATION_POOL[Math.floor(Math.random() * LOCATION_POOL.length)]

  return { cause, depthMeters, trustScore, ...locSeed }
}

// ---------------------------------------------------------------------------
// Confirmation messages by language
// ---------------------------------------------------------------------------

function confirmMessage(
  reportId: string,
  alertId: string,
  depth: string,
  isNew: boolean,
  lang: string,
): string {
  const action = isNew ? { en: "created", ms: "dicipta", id: "dibuat", th: "ถูกสร้าง" } : { en: "updated", ms: "dikemas kini", id: "diperbarui", th: "ถูกอัปเดต" }
  const msgs: Record<string, string> = {
    en: `✅ Report #${reportId} logged. Depth: ${depth}. Alert ${alertId} ${action.en} in Command Center.`,
    ms: `✅ Laporan #${reportId} direkod. Kedalaman: ${depth}. Amaran ${alertId} ${action.ms} di Pusat Kawalan.`,
    id: `✅ Laporan #${reportId} dicatat. Kedalaman: ${depth}. Peringatan ${alertId} ${action.id} di Pusat Komando.`,
    th: `✅ รายงาน #${reportId} ถูกบันทึก ความลึก: ${depth} การแจ้งเตือน ${alertId} ${action.th} ในศูนย์บัญชาการ`,
  }
  return msgs[lang] ?? msgs.en
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------

export async function GET() {
  return NextResponse.json(store.getReports())
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    text = "",
    language = "en",
    location: userLocation,
    coords = "",
    cause: userCause,
    depthMeters: userDepth,
  } = body as {
    text?: string
    language?: string
    location?: string
    coords?: string
    cause?: "drainage" | "rainfall" | "unknown"
    depthMeters?: number
  }

  const analysed = analyseText(text)
  const finalCause = userCause ?? analysed.cause
  const finalDepth = userDepth ?? analysed.depthMeters
  const finalLocation = userLocation ?? analysed.location

  const { alert, isNew } = store.upsertAlert(
    finalLocation,
    analysed.block,
    finalCause,
    finalDepth,
    analysed.lat,
    analysed.lng,
  )

  const report = store.addReport({
    id: `R${Date.now()}`,
    text,
    location: finalLocation,
    coords,
    depth: `${finalDepth.toFixed(1)}m`,
    depthMeters: finalDepth,
    cause: finalCause,
    language,
    timestamp: new Date().toISOString(),
    alertId: alert.id,
    trustScore: analysed.trustScore,
  })

  return NextResponse.json({
    report,
    alert,
    isNew,
    message: confirmMessage(report.id, alert.id, report.depth, isNew, language),
  })
}
