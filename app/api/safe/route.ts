import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/store"

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { location = "Unknown" } = body as { location?: string }

  const safeStatus = store.addSafeStatus({
    id: `S${Date.now()}`,
    location,
    timestamp: new Date().toISOString(),
  })

  return NextResponse.json({
    safeStatus,
    message: "Safety status broadcasted to Command Center.",
  })
}

export async function GET() {
  return NextResponse.json(store.getSafeStatuses())
}
