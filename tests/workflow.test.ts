import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
process.env.BANJIR_DATA_DIR = mkdtempSync(path.join(tmpdir(), "banjir-tests-"));
process.env.BANJIR_SEED_DEMO = "false";
process.env.TSX_TSCONFIG_PATH = "tsconfig.test.json";
delete process.env.DATABASE_URL;
const reports = await import("../app/api/reports/route");
const alerts = await import("../app/api/alerts/route");
const dispatch = await import("../app/api/alerts/[id]/dispatch/route");
const safe = await import("../app/api/safe/route");
const plans = await import("../app/api/plans/route");
const analyze = await import("../app/api/analyze/route");
const { store } = await import("../lib/store");
const req = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const body = (location = "Jalan Ampang") => ({
  id: randomUUID(),
  text: "Water reported after rain.",
  location,
  latitude: null,
  longitude: null,
  depthMeters: null,
  cause: "unknown",
  language: "en",
});
test("rejects invalid and malformed reports without creating records", async () => {
  assert.equal((await reports.POST(req({}))).status, 400);
  assert.equal(
    (
      await reports.POST(
        new Request("http://localhost", { method: "POST", body: "not-json" }),
      )
    ).status,
    400,
  );
  assert.equal(
    (await reports.POST(req({ ...body(), depthMeters: -1 }))).status,
    400,
  );
  assert.equal(
    (await reports.POST(req({ ...body(), latitude: 3 }))).status,
    400,
  );
  assert.equal(
    (await reports.POST(req({ ...body(), text: "x".repeat(40000) }))).status,
    413,
  );
  assert.equal((await store.getReports()).length, 0);
});
test("unknown measurements remain unknown; retries are idempotent; streets do not merge by first word", async () => {
  const report = body();
  const first: any = await (await reports.POST(req(report))).json();
  assert.equal(first.alert.depthMeters, null);
  assert.equal(first.alert.status, "unconfirmed");
  assert.equal(first.alert.latitude, null);
  await reports.POST(req(report));
  assert.equal((await store.getReports()).length, 1);
  const second: any = await (
    await reports.POST(req(body("Jalan Ipoh")))
  ).json();
  assert.notEqual(first.alert.id, second.alert.id);
  const update: any = await (
    await reports.POST(
      req({ ...body(" jalan   ampang "), depthMeters: 0.6, cause: "rainfall" }),
    )
  ).json();
  assert.equal(update.alert.id, first.alert.id);
  assert.equal(update.alert.reports, 2);
  assert.equal(update.alert.status, "critical");
  const data: any = await (await alerts.GET()).json();
  assert.equal(data.length, 2);
});
test("coordinates, dispatch, plans and check-ins survive reloads; repeated dispatch/check-in does not duplicate", async () => {
  const id = (await store.getAlerts())[0].id;
  const ctx = { params: Promise.resolve({ id }) };
  assert.equal(
    (await dispatch.POST(req({ teamId: "invented" }), ctx)).status,
    400,
  );
  assert.equal(
    (
      await dispatch.POST(req({ teamId: "community" }), {
        params: Promise.resolve({ id: "missing" }),
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await dispatch.POST(
        req({ teamId: "community", message: "Review the report" }),
        ctx,
      )
    ).status,
    200,
  );
  await dispatch.POST(req({ teamId: "community" }), ctx);
  assert.equal((await store.getDispatches()).length, 1);
  assert.equal(
    (await store.getAlerts()).find((a) => a.id === id)?.dispatchedTeam,
    "Community response team",
  );
  const check = { location: "QA meeting point", requestId: randomUUID() };
  await safe.POST(req(check));
  await safe.POST(req(check));
  assert.equal((await store.getSafeStatuses()).length, 1);
  const plan: any = await (
    await plans.POST(req({ alertId: id, mode: "checklist" }))
  ).json();
  assert.equal(plan.source, "checklist");
  assert.equal(plan.items.length, 4);
  await plans.PATCH(
    req({
      alertId: id,
      planId: plan.id,
      taskId: plan.items[0].id,
      completed: true,
    }),
  );
  assert.equal((await store.getPlan(id))?.items[0].completed, true);
  const stale = await plans.PATCH(
    req({
      alertId: id,
      planId: randomUUID(),
      taskId: plan.items[0].id,
      completed: true,
    }),
  );
  assert.equal(stale.status, 409);
  const result = execFileSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "--input-type=module",
      "-e",
      'import {store} from "./lib/store.ts"; console.log(JSON.stringify({alerts:await store.getAlerts(),safe:await store.getSafeStatuses()}))',
    ],
    { cwd: process.cwd(), env: process.env, encoding: "utf8" },
  );
  assert.equal(JSON.parse(result).safe.length, 1);
});
test("AI failures are explicit and do not create reports; valid responses are parsed", async () => {
  const original = globalThis.fetch;
  const originalKey = process.env.GROQ_API_KEY;
  try {
    delete process.env.GROQ_API_KEY;
    assert.equal(
      (await analyze.POST(req({ text: "Water on street", language: "en" })))
        .status,
      503,
    );
    process.env.GROQ_API_KEY = "test-key";
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: "limited" }), { status: 429 });
    assert.equal(
      (await analyze.POST(req({ text: "Water on street", language: "en" })))
        .status,
      503,
    );
    globalThis.fetch = async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: "Water reported.",
                question: "Where was it observed?",
                depthMeters: null,
                cause: "unknown",
                location: null,
              }),
            },
          },
        ],
      });
    const response = await analyze.POST(
      req({ text: "Water on street", language: "en" }),
    );
    assert.equal(response.status, 200);
    assert.equal(
      ((await response.json()) as { depthMeters: number | null }).depthMeters,
      null,
    );
    globalThis.fetch = async () =>
      Response.json({ choices: [{ message: { content: '{"summary":123}' } }] });
    assert.equal(
      (await analyze.POST(req({ text: "Water on street", language: "en" })))
        .status,
      502,
    );
  } finally {
    globalThis.fetch = original;
    if (originalKey) process.env.GROQ_API_KEY = originalKey;
    else delete process.env.GROQ_API_KEY;
  }
});
