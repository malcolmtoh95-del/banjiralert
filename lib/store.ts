import { randomUUID } from "node:crypto";
import { readState, writeState, config } from "#platform";
import type { Alert, Dispatch, FloodReport, Plan, SafeStatus } from "./types";
interface State {
  aiUsage?: { day: string; count: number };
  alerts: Alert[];
  reports: FloodReport[];
  dispatches: Dispatch[];
  safe: SafeStatus[];
  plans: Plan[];
}
export function severity(depth: number | null): Alert["status"] {
  return depth === null ? "unconfirmed" : depth >= 0.5 ? "critical" : "warning";
}
function seed(): State {
  const now = new Date().toISOString();
  const alerts: Alert[] =
    config("BANJIR_SEED_DEMO") === "false"
      ? []
      : [
          {
            location: "Jalan Ampang",
            latitude: 3.148,
            longitude: 101.717,
            depthMeters: 0.5,
            cause: "rainfall" as const,
          },
          {
            location: "Taman Desa Wangsa",
            latitude: 3.193,
            longitude: 101.734,
            depthMeters: 0.3,
            cause: "drainage" as const,
          },
          {
            location: "Jalan Ipoh Lama",
            latitude: 3.182,
            longitude: 101.679,
            depthMeters: 0.2,
            cause: "drainage" as const,
          },
          {
            location: "Sri Petaling",
            latitude: 3.083,
            longitude: 101.693,
            depthMeters: 0.1,
            cause: "rainfall" as const,
          },
        ].map((a, i) => ({
          ...a,
          id: `sample-${i + 1}`,
          status: severity(a.depthMeters),
          reports: 1,
          sample: true,
          createdAt: now,
          updatedAt: now,
          dispatchedTeam: null,
        }));
  return { alerts, reports: [], dispatches: [], safe: [], plans: [] };
}

const read = () => readState(seed());
const write = <T>(fn: (s: State) => T) => writeState(seed(), fn);
export const store = {
  takeAiBudget: (limit: number) =>
    write((s) => {
      const day = new Date().toISOString().slice(0, 10);
      if (s.aiUsage?.day !== day) s.aiUsage = { day, count: 0 };
      if (s.aiUsage!.count >= limit) return false;
      s.aiUsage!.count++;
      return true;
    }),
  getAlerts: async () => (await read()).alerts,
  getReports: async () => (await read()).reports,
  getSafeStatuses: async () => (await read()).safe,
  getDispatches: async () => (await read()).dispatches,
  getPlan: async (alertId: string) =>
    (await read()).plans.find((p) => p.alertId === alertId) || null,
  addReport: (input: Omit<FloodReport, "timestamp" | "alertId">) =>
    write((s) => {
      const duplicate = s.reports.find((r) => r.id === input.id);
      if (duplicate)
        return {
          report: duplicate,
          alert: s.alerts.find((a) => a.id === duplicate.alertId)!,
        };
      const now = new Date().toISOString();
      const normalize = (value: string) =>
        value.trim().toLocaleLowerCase().replace(/\s+/g, " ");
      let alert = s.alerts.find(
        (a) =>
          !a.sample &&
          normalize(a.location) === normalize(input.location) &&
          Date.now() - Date.parse(a.updatedAt) < 86400000 &&
          (input.latitude === null ||
            a.latitude === null ||
            (Math.abs(input.latitude - a.latitude) < 0.01 &&
              Math.abs(input.longitude! - a.longitude!) < 0.01)),
      );
      if (!alert) {
        alert = {
          id: randomUUID(),
          location: input.location,
          latitude: input.latitude,
          longitude: input.longitude,
          depthMeters: input.depthMeters,
          cause: input.cause,
          status: severity(input.depthMeters),
          reports: 0,
          sample: false,
          createdAt: now,
          updatedAt: now,
          dispatchedTeam: null,
        };
        s.alerts.unshift(alert);
      }
      alert.reports++;
      alert.updatedAt = now;
      if (input.depthMeters !== null)
        alert.depthMeters = Math.max(alert.depthMeters ?? 0, input.depthMeters);
      if (input.latitude !== null) {
        alert.latitude = input.latitude;
        alert.longitude = input.longitude;
      }
      if (input.cause !== "unknown") alert.cause = input.cause;
      alert.status = severity(alert.depthMeters);
      const report = { ...input, alertId: alert.id, timestamp: now };
      s.reports.push(report);
      return { report, alert };
    }),
  addDispatch: (input: Omit<Dispatch, "id" | "timestamp">) =>
    write((s) => {
      const alert = s.alerts.find((a) => a.id === input.alertId);
      if (!alert) throw new Error("Alert not found");
      const existing = s.dispatches.find((d) => d.alertId === input.alertId);
      if (existing) return existing;
      const dispatch = {
        ...input,
        id: randomUUID(),
        timestamp: new Date().toISOString(),
      };
      s.dispatches.push(dispatch);
      alert.dispatchedTeam = input.teamName;
      return dispatch;
    }),
  addSafeStatus: (location: string, requestId: string) =>
    write((s) => {
      const existing = s.safe.find((item) => item.requestId === requestId);
      if (existing) return existing;
      const status = {
        id: randomUUID(),
        location,
        requestId,
        timestamp: new Date().toISOString(),
      };
      s.safe.unshift(status);
      return status;
    }),
  savePlan: (plan: Plan) =>
    write((s) => {
      s.plans = s.plans.filter((p) => p.alertId !== plan.alertId);
      s.plans.push(plan);
      return plan;
    }),
  toggleTask: (
    alertId: string,
    planId: string,
    taskId: string,
    completed: boolean,
  ) =>
    write((s) => {
      const plan = s.plans.find(
        (p) => p.alertId === alertId && p.id === planId,
      );
      const task = plan?.items.find((i) => i.id === taskId);
      if (!plan || !task) return null;
      task.completed = completed;
      return plan;
    }),
};
