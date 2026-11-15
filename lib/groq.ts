import { store } from "./store";
import { config } from "#platform";
import { HttpError } from "./http";
export async function groq(path: string, body: unknown, multipart = false) {
  const key = config("GROQ_API_KEY");
  if (!key)
    throw new HttpError(
      "AI is not configured. You can still submit a report manually.",
      503,
    );
  const configuredLimit = Number(config("GROQ_DAILY_REQUEST_LIMIT") || 100);
  const limit = Number.isFinite(configuredLimit)
    ? Math.max(1, Math.min(1000, configuredLimit))
    : 100;
  if (!(await store.takeAiBudget(limit)))
    throw new HttpError(
      "The demo has reached its daily AI limit. Manual reports and standard checklists still work.",
      429,
    );
  let response: Response;
  try {
    response = await fetch("https://api.groq.com/openai/v1/" + path, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        ...(multipart ? {} : { "Content-Type": "application/json" }),
      },
      body: multipart ? (body as FormData) : JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    throw new HttpError(
      "AI service did not respond. Please retry or continue manually.",
      503,
    );
  }
  if (!response.ok)
    throw new HttpError(
      response.status === 429
        ? "AI is busy or has reached its usage limit. Try again later."
        : "AI service is unavailable. Check the server API key and model settings, or continue manually.",
      503,
    );
  return response.json();
}
export async function completion(system: string, text: string, image?: string) {
  const data = await groq("chat/completions", {
    model: image
      ? config("GROQ_VISION_MODEL") || "qwen/qwen3.8-27b"
      : config("GROQ_TEXT_MODEL") || "openai/gpt-oss-20b",
    temperature: 0.2,
    max_completion_tokens: 5000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: image
          ? [
              { type: "text", text },
              { type: "image_url", image_url: { url: image } },
            ]
          : text,
      },
    ],
  });
  try {
    return JSON.parse(
      (data as { choices: { message: { content: string } }[] }).choices[0]
        .message.content,
    );
  } catch {
    throw new HttpError(
      "AI returned an incomplete response. Please retry.",
      502,
    );
  }
}
