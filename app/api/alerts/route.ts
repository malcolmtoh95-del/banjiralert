import { NextResponse } from "next/server"
import { store } from "@/lib/store"

function timeAgo(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime()
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return "just now"
  if (mins === 1) return "1 min ago"
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  return hours === 1 ? "1 hr ago" : `${hours} hrs ago`
}

export async function GET() {
  const alerts = store.getAlerts().map((a) => ({
    ...a,
    time: timeAgo(a.createdAt),
  }))
  return NextResponse.json(alerts)
}
