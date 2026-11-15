export async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    signal: options.signal || AbortSignal.timeout(55000),
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok)
    throw new Error(data.error || "Request failed. Please try again.");
  return data as T;
}
export const json = (body: unknown, method = "POST"): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
export const errorText = (e: unknown) =>
  e instanceof Error
    ? e.name === "TimeoutError"
      ? "The request took too long. Please retry."
      : e.message
    : "Something went wrong. Please retry.";
