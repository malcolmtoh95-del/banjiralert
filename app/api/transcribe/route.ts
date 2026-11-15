import { api, HttpError } from "@/lib/http";
import { groq } from "@/lib/groq";
export const runtime = "nodejs";
export async function POST(req: Request) {
  return api(async () => {
    if (Number(req.headers.get("content-length")) > 8500000)
      throw new HttpError(
        "Recording is too large. Keep it under one minute.",
        413,
      );
    const data = await req.formData();
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 8000000)
      throw new HttpError("Add an audio recording under 8 MB.");
    if (!/^(audio\/(webm|ogg|mp4|mpeg|wav)|video\/webm)/.test(file.type))
      throw new HttpError("Unsupported audio format.");
    const form = new FormData();
    form.set("file", file);
    form.set("model", "whisper-large-v3-turbo");
    form.set("response_format", "json");
    const language = data.get("language");
    if (
      typeof language === "string" &&
      ["en", "ms", "id", "th"].includes(language)
    )
      form.set("language", language);
    const result = (await groq("audio/transcriptions", form, true)) as {
      text?: unknown;
    };
    if (typeof result.text !== "string" || !result.text.trim())
      throw new HttpError("No speech was detected. Please try again.");
    return { text: result.text.slice(0, 6000) };
  });
}
