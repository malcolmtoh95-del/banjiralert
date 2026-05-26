import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/store"

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const body = await req.json()
  const { teamId, teamName, message } = body as {
    teamId: string
    teamName: string
    message?: string
  }

  if (!teamId || !teamName) {
    return NextResponse.json(
      { error: "teamId and teamName are required" },
      { status: 400 },
    )
  }

  const alerts = store.getAlerts()
  const alert = alerts.find((a) => a.id === id)
  if (!alert) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 })
  }

  const dispatch = store.addDispatch({
    id: `D${Date.now()}`,
    alertId: id,
    teamId,
    teamName,
    message,
    timestamp: new Date().toISOString(),
  })

  // Return the updated alert
  const updated = store.getAlerts().find((a) => a.id === id)

  return NextResponse.json({ dispatch, alert: updated })
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const dispatches = store.getDispatches().filter((d) => d.alertId === id)
  return NextResponse.json(dispatches)
}
