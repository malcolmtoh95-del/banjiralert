import { z } from "zod";
import { store } from "@/lib/store";
import { TEAMS } from "@/lib/types";
import { api, HttpError, jsonBody } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Context) {
  return api(async () => {
    const { id } = await ctx.params;
    const body = z
      .object({
        teamId: z.string(),
        message: z.string().trim().max(1000).default(""),
      })
      .parse(await jsonBody(req));
    const team = TEAMS.find((t) => t.id === body.teamId);
    if (!team) throw new HttpError("Choose a response team.");
    if (!(await store.getAlerts()).some((a) => a.id === id))
      throw new HttpError("Alert not found.", 404);
    return store.addDispatch({
      alertId: id,
      teamId: team.id,
      teamName: team.name,
      message: body.message,
    });
  });
}
export async function GET(_req: Request, ctx: Context) {
  return api(async () => {
    const { id } = await ctx.params;
    return (await store.getDispatches()).filter((d) => d.alertId === id);
  });
}
