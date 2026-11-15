export type Cause = "drainage" | "rainfall" | "unknown";
export interface FloodReport {
  id: string;
  text: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  depthMeters: number | null;
  cause: Cause;
  language: string;
  timestamp: string;
  alertId: string;
}
export interface Alert {
  id: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  depthMeters: number | null;
  cause: Cause;
  status: "critical" | "warning" | "unconfirmed";
  reports: number;
  sample: boolean;
  createdAt: string;
  updatedAt: string;
  dispatchedTeam: string | null;
}
export interface Dispatch {
  id: string;
  alertId: string;
  teamId: string;
  teamName: string;
  message: string;
  timestamp: string;
}
export interface SafeStatus {
  id: string;
  location: string;
  timestamp: string;
  requestId: string;
}
export interface ActionItem {
  id: string;
  text: string;
  detail: string;
  category: "verify" | "comms" | "logistics" | "evacuate";
  priority: "High" | "Medium" | "Low";
  completed: boolean;
}
export interface Plan {
  id: string;
  alertId: string;
  summary: string;
  items: ActionItem[];
  source: "groq" | "checklist";
  createdAt: string;
  alertUpdatedAt: string;
}
export const TEAMS = [
  { id: "community", name: "Community response team" },
  { id: "drainage", name: "Drainage assessment team" },
  { id: "relief", name: "Relief coordination team" },
];
export const depthLabel = (depth: number | null) =>
  depth === null ? "Not reported" : `${depth} m`;
