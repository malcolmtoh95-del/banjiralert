import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Miniflare } from "miniflare";
import { d1Storage } from "../lib/d1-storage";
test("D1 preserves concurrent writes and data across runtime restarts", async () => {
  const directory = mkdtempSync(path.join(tmpdir(), "banjir-d1-"));
  const options = {
    modules: true,
    script: "export default {fetch(){return new Response('ok')}}",
    compatibilityDate: "2026-05-15",
    d1Databases: ["DB"],
    d1Persist: directory,
  };
  let runtime = new Miniflare(options);
  try {
    const db = await runtime.getD1Database("DB");
    await db.exec(
      readFileSync("drizzle/0000_slim_rage.sql", "utf8").replace(/\r?\n/g, " "),
    );
    const storage = d1Storage(db);
    await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        storage.write({ entries: [] as number[] }, (state) => {
          state.entries.push(i);
          return i;
        }),
      ),
    );
    const result = await storage.read({ entries: [] as number[] });
    assert.equal(result.entries.length, 8);
    assert.equal(new Set(result.entries).size, 8);
    await runtime.dispose();
    runtime = new Miniflare(options);
    assert.equal(
      (
        await d1Storage(await runtime.getD1Database("DB")).read({
          entries: [] as number[],
        })
      ).entries.length,
      8,
    );
  } finally {
    await runtime.dispose();
  }
});
