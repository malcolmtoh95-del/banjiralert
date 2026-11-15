import { store } from "@/lib/store";
import { api } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return api(() => store.getAlerts());
}
