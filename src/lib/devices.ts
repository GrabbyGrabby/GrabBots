import type { BotComputersPayload, BotComputerRow } from "../../shared/bot-computers";
import { api } from "@/state/api";
import { isLocalPcHost } from "./host-environment";
import type { PublicPhone } from "./phones";

export interface DevicesOverview {
  computers: BotComputerRow[];
  phones: PublicPhone[];
  sessions: unknown[];
  now: number;
}

export async function fetchBotComputers(): Promise<BotComputerRow[]> {
  try {
    const res = await api<BotComputersPayload>("/api/computers/bots", { background: true });
    if (res && Array.isArray(res.rows)) {
      return res.rows;
    }
  } catch {
    // Return empty on web/worker or offline without errors
  }
  return [];
}

export async function fetchDevicesOverview(): Promise<DevicesOverview> {
  const [computersRes, phonesRes, sessionsRes] = await Promise.allSettled([
    fetchBotComputers(),
    api<{ phones: PublicPhone[] }>("/api/phones", { background: true }).catch(() => ({ phones: [] })),
    api<{ sessions?: unknown[] }>("/api/auth/sessions", { background: true }).catch(() => ({ sessions: [] })),
  ]);

  const computers = computersRes.status === "fulfilled" ? computersRes.value : [];
  const phones = phonesRes.status === "fulfilled" && Array.isArray(phonesRes.value?.phones) ? phonesRes.value.phones : [];
  const sessions = sessionsRes.status === "fulfilled" && Array.isArray(sessionsRes.value?.sessions) ? sessionsRes.value.sessions : [];

  return {
    computers,
    phones,
    sessions,
    now: Date.now(),
  };
}

export function formatBotComputerLocation(row?: BotComputerRow): {
  label: string;
  tone: "local" | "cloud" | "browser" | "paused" | "neutral";
  details?: string;
} {
  if (!row) {
    if (isLocalPcHost()) {
      return { label: "On this PC", tone: "local" };
    }
    return { label: "Browser", tone: "browser" };
  }

  if (row.state === "asleep") {
    return { label: "Paused", tone: "paused", details: "Desktop is asleep" };
  }

  switch (row.kind) {
    case "local":
      return { label: "On this PC", tone: "local", details: row.name || "Local computer" };
    case "cloud":
      return { label: "Cloud desktop", tone: "cloud", details: row.name || "Cloud desktop" };
    case "vps":
      return { label: "VPS desktop", tone: "cloud", details: row.vps?.alias ? `VPS: ${row.vps.alias}` : undefined };
    case "vm":
      return { label: "Private desktop", tone: "local", details: row.name || "Local VM" };
    case "browser":
      return { label: "Browser", tone: "browser", details: "Built-in browser" };
    case "off":
      return { label: "Paused", tone: "paused", details: "Screen control off" };
    case "auto":
      if (row.autoKind === "cloud") return { label: "Cloud desktop", tone: "cloud", details: "Auto-selected" };
      if (row.autoKind === "local") return { label: "On this PC", tone: "local", details: "Auto-selected" };
      return { label: "Browser", tone: "browser", details: "Auto-selected" };
    default:
      return { label: "Browser", tone: "neutral" };
  }
}
