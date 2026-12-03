export const PAGE_APP_LIMITS = {
  pageQueryRows: 5_000,
  pageQueryBytes: 1_000_000,
  pageQuerySqlChars: 20_000,
  pageQueryMs: 10_000,
  pageStateKeyChars: 200,
  pageStateValueBytes: 64 * 1024,
  pageStateBytes: 256 * 1024,
  pageStateKeys: 200,
  pageConnectors: 8,
  pageConnectorTools: 24,
  pageConnectorArgsBytes: 64 * 1024,
  pageConnectorResultBytes: 512 * 1024,
  pageConnectorMs: 60_000,
  pageConnectorErrorChars: 1_000,
  pageConnectorCallsPerMinute: 30,
  connectorCallsPerMinute: 60,
} as const;

export type AppConnectorUse = { connector: string; tools: string[] } | { server: string; tools: string[] };

export const APP_USES = ["data", "state"] as const;
export type AppUse = (typeof APP_USES)[number];

export const PAGE_RPC_METHODS = [
  "grabbots/data/query",
  "grabbots/state/get",
  "grabbots/state/set",
  "grabbots/state/keys",
  "grabbots/connectors/call",
  "grabbots/connectors/list",
] as const;
export type PageRpcMethod = (typeof PAGE_RPC_METHODS)[number];
export type PageUse = "data" | "state" | "connectors";

export const RPC_METHOD_NOT_FOUND = -32601;
export const RPC_INVALID_PARAMS = -32602;
export const RPC_HOST_REFUSED = -32000;

export function pageMethodUse(method: PageRpcMethod): PageUse {
  return method === "grabbots/data/query" ? "data" : method.startsWith("grabbots/connectors/") ? "connectors" : "state";
}

export function pageUseRefusal(use: PageUse, room: boolean): string {
  if (use === "connectors") {
    return room ? "In a room, a page cannot call connected apps." : 'This page declared no connector tools: show it with uses naming each tool, e.g. ["gmail:GMAIL_FETCH_EMAILS"].';
  }
  if (room) return "In a room, a page cannot read its bot's data or keep state.";
  return `This page did not declare "${use}": show it with uses: ["${use}"] to ${use === "data" ? "read its bot's data" : "keep state"}.`;
}

export type PageConnectorTarget = { connector: string; tool: string } | { server: string; tool: string };

export function pageConnectorTarget(params: Record<string, unknown>, declared: readonly AppConnectorUse[]): PageConnectorTarget | null {
  const tool = params.tool, given = params.name ?? params.connector ?? params.server;
  if (typeof tool !== "string" || !tool || tool.length > 128 || typeof given !== "string" || !given || given.length > 68) return null;
  const name = given.trim().toLowerCase();
  if (typeof params.server === "string" || name.startsWith("mcp:")) return { server: name.replace(/^mcp:/, ""), tool };
  if (typeof params.connector === "string") return { connector: name, tool };
  const app = declared.some((group) => "connector" in group && group.connector === name);
  return !app && declared.some((group) => "server" in group && group.server === name) ? { server: name, tool } : { connector: name, tool };
}

export function pageConnectorUndeclared(target: PageConnectorTarget): string {
  const named = "server" in target ? `mcp:${target.server}:${target.tool}` : `${target.connector}:${target.tool}`;
  return `This page did not declare ${target.tool}: list "${named}" in show_html uses to call it.`;
}

export function appUsesList(uses: readonly AppUse[], connectors: readonly AppConnectorUse[] = []): string[] {
  return [...uses, ...connectors.flatMap((group: AppConnectorUse) => group.tools.map((tool: string) => ("server" in group ? `mcp:${group.server}:${tool}` : `${group.connector}:${tool}`)))];
}
