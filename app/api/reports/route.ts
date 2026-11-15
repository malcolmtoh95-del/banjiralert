import { z } from "zod";
import { store } from "@/lib/store";
import { api, jsonBody } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const schema = z
  .object({
    id: z.string().uuid(),
    text: z.string().trim().min(5, "Describe what you observed.").max(6000),
    location: z.string().trim().min(2, "Enter a street or landmark.").max(160),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    depthMeters: z.number().min(0).max(20).nullable(),
    cause: z.enum(["drainage", "rainfall", "unknown"]),
    language: z.enum(["en", "ms", "id", "th"]),
  })
  .refine(
    (v) => (v.latitude === null) === (v.longitude === null),
    "Both coordinates are required.",
  );
export async function GET() {
  return api(() => store.getReports());
}
export async function POST(req: Request) {
  return api(async () => store.addReport(schema.parse(await jsonBody(req))));
}
