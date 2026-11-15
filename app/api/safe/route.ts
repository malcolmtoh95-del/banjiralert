import { z } from "zod";
import { store } from "@/lib/store";
import { api, jsonBody } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const schema = z.object({
  location: z.string().trim().min(2).max(160),
  requestId: z.string().uuid(),
});
export async function GET() {
  return api(() => store.getSafeStatuses());
}
export async function POST(req: Request) {
  return api(async () => {
    const body = schema.parse(await jsonBody(req));
    return store.addSafeStatus(body.location, body.requestId);
  });
}
