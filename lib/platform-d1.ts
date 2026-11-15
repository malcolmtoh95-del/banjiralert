import { env } from "cloudflare:workers";
import { d1Storage } from "./d1-storage";
export const config = (key: string) =>
  (env as unknown as Record<string, string | undefined>)[key];
function storage() {
  if (!env.DB) throw new Error("D1 binding is unavailable");
  return d1Storage(env.DB);
}
export async function readState<S>(initial: S): Promise<S> {
  return storage().read(initial);
}
export async function writeState<S, T>(
  initial: S,
  fn: (s: S) => T,
): Promise<T> {
  return storage().write(initial, fn);
}
