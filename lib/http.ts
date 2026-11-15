import { NextResponse } from "next/server";
import { z } from "zod";
export class HttpError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function jsonBody(request: Request, limit = 32000) {
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError("Request body is required.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new HttpError("Request is too large.", 413);
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError("Invalid JSON request.");
  }
}
export async function api(fn: () => unknown | Promise<unknown>) {
  try {
    return NextResponse.json(await fn(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json(
        { error: e.issues[0]?.message || "Invalid input." },
        { status: 400 },
      );
    if (e instanceof HttpError)
      return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(
      "BanjirAlert request failed:",
      e instanceof Error
        ? e.message.replace(/gsk_[A-Za-z0-9]+/g, "[redacted]")
        : "Unknown error",
    );
    return NextResponse.json(
      {
        error:
          "Could not complete the request. Please retry. Check server storage configuration if this continues.",
      },
      { status: 500 },
    );
  }
}
