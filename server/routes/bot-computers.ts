import { vpsServerId, type BotComputerKind, type BotComputerRow, type BotComputersPayload, type BotComputerState } from "../../shared/bot-computers.ts";
import { boatIdOf, deadBoatOf } from "../boat.ts";
import { boatHealth } from "../boat-health.ts";
import { mapComputerState, type ComputerFrames } from "../computer-frames.ts";
import type { AppConfig } from "../config.ts";
import { shouldMountLocalComputer } from "../local-routing.ts";
import type { RequestAuth } from "../request-auth.ts";
import type { BotRecord, Store } from "../store.ts";
import type { SurfacePlan } from "../surface.ts";
import { teamComputerOwner, type TeamComputers } from "../team-computers.ts";
import { vpsConfigForBot, vpsSshAliasForBot } from "../vps-hosts.ts";
import { PASS, type RouteHandler } from "./table.ts";

export const BOT_COMPUTERS_PATH = "/api/computers/bots";

export interface BotComputersHost {
  surfacePlan(bot: BotRecord, threadId?: string): Pick<SurfacePlan, "computer" | "browser">;
  visibleFor(auth: RequestAuth): { bot(botId: string): boolean; thread(threadId: string): boolean };
  engineCapabilities(bot: BotRecord): { computerMcp?: boolean; localComputerMcp?: boolean } | undefined;
  cloudHome: boolean;
  thisComputerConnected(): boolean;
}

export interface BotComputersRouteDeps {
  cfg: AppConfig;
  store: Pick<Store, "bots" | "tasks">;
  teamComputers: Pick<TeamComputers, "forBot">;
  frames: Pick<ComputerFrames, "machine" | "available"> & { listedAt?(): number | null };
  localVmSeen: Pick<Set<string>, "has">;
  localVmActiveThreads: Pick<Map<string, string>, "has">;
  localVmTargetForStatus(botId: string, threadId?: string): { key: string };
  botComputers: BotComputersHost;
  now?(): number;
  platform?: NodeJS.Platform;
  lastVpsStatus?(config: unknown, botId: string): { at?: number | null; status: { daemonUp: boolean; container: "running" | "stopped" | "missing"; desktopReady: boolean; ready: boolean } } | null | undefined;
  lastLocalVmStatus?(target: { key: string }): { at?: number | null; status: { daemonUp: boolean; container: "running" | "stopped" | "missing"; desktopReady: boolean; ready: boolean } } | null | undefined;
  vpsContainerName?(botId: string): string;
}

type Place = Omit<BotComputerRow, "botId" | "threadId">;
type Reading = { state: BotComputerState; at: number | null };

const UNKNOWN: Reading = { state: "unknown", at: null };

function newest(readings: readonly Reading[]): Reading {
  return readings.reduce<Reading | null>((best, one) => (!best || (one.at ?? -1) > (best.at ?? -1) ? one : best), null) ?? UNKNOWN;
}

export function containerState(status: { daemonUp: boolean; container: "running" | "stopped" | "missing"; desktopReady: boolean; ready: boolean }): BotComputerState {
  if (!status.daemonUp) return "unreachable";
  if (status.container === "missing") return "none";
  if (status.container === "stopped") return "asleep";
  if (status.ready) return "ready";
  return status.desktopReady ? "unreachable" : "starting";
}

const CLOUD_STATES: Record<string, BotComputerState> = {
  idle: "ready", working: "ready", starting: "starting", asleep: "asleep", problem: "unreachable", off: "unknown",
};

export function botComputerRows(deps: BotComputersRouteDeps, visible: ReturnType<BotComputersHost["visibleFor"]>): BotComputerRow[] {
  const { cfg, store, teamComputers, frames, botComputers: host } = deps;
  const now = deps.now?.() ?? Date.now();
  let connected: boolean | undefined;
  const thisComputer = () => (connected ??= host.thisComputerConnected());

  const cloudReading = (owner: string, boxId: string | undefined): Reading => {
    const since = boxId ? boatHealth.notRespondingSince(boxId) : null;
    if (since !== null) return { state: "unreachable", at: since };
    const readings: Reading[] = [];
    const listedAt = frames.available() && typeof frames.listedAt === "function" ? frames.listedAt() : null;
    if (listedAt !== null) {
      const machine = frames.machine(owner);
      readings.push({ state: machine ? (CLOUD_STATES[mapComputerState(machine, false)] ?? "unknown") : "none", at: listedAt });
    }
    const answeredAt = boxId ? boatHealth.lastAnsweredAt(boxId) : null;
    if (answeredAt !== null) readings.push({ state: "ready", at: answeredAt });
    if (!readings.length && deadBoatOf(owner)) return { state: "unreachable", at: null };
    return newest(readings);
  };

  const describe = (kind: Exclude<BotComputerKind, "auto">, bot: BotRecord, threadId: string | undefined): Place => {
    if (kind === "cloud") {
      const team = teamComputers.forBot(bot);
      const owner = team ? teamComputerOwner(team.id) : bot.id;
      const boxId = boatIdOf(owner) ?? (frames.machine(owner) as { boxId?: string } | undefined)?.boxId;
      const reading = cloudReading(owner, boxId);
      return {
        kind, computerId: `cloud:${owner}`, name: team?.name ?? null, state: reading.state, stateAt: reading.at,
        ...(team ? { teamComputerId: team.id } : {}), ...(boxId ? { boxId } : {}),
      };
    }
    if (kind === "vps") {
      const alias = vpsSshAliasForBot(cfg, bot);
      if (!alias) return { kind, computerId: null, name: null, state: "none", stateAt: null };
      const container = deps.vpsContainerName ? deps.vpsContainerName(bot.id) : `omb-${bot.id}`;
      const last = deps.lastVpsStatus ? deps.lastVpsStatus(vpsConfigForBot(cfg, bot), bot.id) : null;
      return {
        kind, computerId: `vps:${alias}/${container}`, name: cfg.vpsServers?.find((server) => server.sshAlias === alias)?.name ?? null,
        state: last ? containerState(last.status) : "unknown", stateAt: last?.at ?? null,
        vps: { serverId: vpsServerId(alias), alias, container },
      };
    }
    if (kind === "vm") {
      const target = deps.localVmTargetForStatus(bot.id, threadId);
      const last = deps.lastLocalVmStatus ? deps.lastLocalVmStatus(target) : null;
      const reading: Reading = deps.localVmActiveThreads.has(target.key) ? { state: "ready", at: now }
        : last ? { state: containerState(last.status), at: last.at ?? null } : UNKNOWN;
      return { kind, computerId: `vm:${target.key}`, name: null, state: reading.state, stateAt: reading.at };
    }
    if (kind === "local") {
      const ready = thisComputer();
      return { kind, computerId: "local", name: cfg.computerName?.trim() || null, state: ready ? "ready" : "unreachable", stateAt: ready ? now : null };
    }
    return { kind, computerId: null, name: null, state: kind === "off" ? "none" : "unknown", stateAt: null };
  };

  const autoKind = (bot: BotRecord, threadId: string | undefined, browser: boolean): Exclude<BotComputerKind, "auto"> | null => {
    const caps = host.engineCapabilities(bot);
    const vps = (bot as { cloudBackend?: string }).cloudBackend === "vps";
    const vmMaybe = !host.cloudHome && caps?.computerMcp === true && deps.localVmSeen.has(deps.localVmTargetForStatus(bot.id, threadId).key);
    const local = !host.cloudHome && shouldMountLocalComputer({ requested: undefined, hostPlatform: deps.platform ?? process.platform,
      providerSupportsLocal: caps?.localComputerMcp === true }) && thisComputer();
    if (vmMaybe || (vps && local)) return null;
    if (local) return "local";
    if (vps) return "vps";
    return browser ? "browser" : "off";
  };

  const place = (bot: BotRecord, threadId?: string): Place => {
    const plan = host.surfacePlan(bot, threadId);
    if (plan.computer === undefined) {
      const resolved = autoKind(bot, threadId, plan.browser);
      return resolved ? { ...describe(resolved, bot, threadId), kind: "auto", autoKind: resolved }
        : { kind: "auto", computerId: null, name: null, state: "unknown", stateAt: null };
    }
    if (plan.computer === "off") return describe(plan.browser ? "browser" : "off", bot, threadId);
    if (plan.computer === "cloud") return describe((bot as { cloudBackend?: string }).cloudBackend === "vps" && !teamComputers.forBot(bot) ? "vps" : "cloud", bot, threadId);
    return describe(plan.computer, bot, threadId);
  };

  return store.bots.filter((bot) => !bot.hidden && visible.bot(bot.id)).flatMap((bot) => {
    const own: BotComputerRow = { botId: bot.id, ...place(bot) };
    const chats: BotComputerRow[] = [];
    for (const task of store.tasks(bot.id)) {
      if (!task.archivedAt && visible.thread(task.threadId)) {
        const inChat = place(bot, task.threadId);
        if (inChat.kind !== own.kind || inChat.computerId !== own.computerId) {
          chats.push({ botId: bot.id, threadId: task.threadId, ...inChat });
        }
      }
    }
    return [own, ...chats];
  });
}

export function createBotComputersRoute(deps: BotComputersRouteDeps): RouteHandler {
  return async ({ path, method, auth, json, res }) => {
    if (path !== BOT_COMPUTERS_PATH || method !== "GET") return PASS;
    const now = deps.now?.() ?? Date.now();
    const visible = deps.botComputers.visibleFor(auth);
    return json(res, 200, { now, rows: botComputerRows(deps, visible) } satisfies BotComputersPayload);
  };
}
