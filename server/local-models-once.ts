import { INJECT_SEP, localHost } from "./drivers/local-inject.ts";
import { pickedName } from "./drivers/ollama-context.ts";
import { OpenAICompatDriver } from "./drivers/openai-compat.ts";

const ROUTED_THROUGH = new Set(["claudeAgent", "codex"]);
const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

export function localServer(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!LOOPBACK.has(parsed.hostname.toLowerCase())) return null;
    return `${parsed.protocol}//loopback:${parsed.port || (parsed.protocol === "https:" ? "443" : "80")}`;
  } catch {
    return null;
  }
}

const sameModel = (model: string) => {
  const name = pickedName(model).toLowerCase();
  return name.endsWith(":latest") ? name.slice(0, -":latest".length) : name;
};

const key = (server: string, model: string) => `${server} ${sameModel(model)}`;

export interface DirectLocalEngine {
  driver: string;
  enabled?: boolean;
  hidden?: boolean;
  config?: unknown;
}

export interface DirectLocal {
  models: Set<string>;
  names: Map<string, string>;
}

export function directLocalModels(
  configs: Readonly<Record<string, DirectLocalEngine>>,
  offered: (instanceId: string, models: readonly string[]) => { name: string; models: readonly string[] } | null,
): DirectLocal {
  const direct: DirectLocal = { models: new Set(), names: new Map() };
  for (const [instanceId, entry] of Object.entries(configs)) {
    if (entry.driver !== "openai-compat" || entry.enabled === false || entry.hidden === true) continue;
    let config: { url: string; model?: string };
    try {
      config = OpenAICompatDriver.decodeConfig(entry.config);
    } catch {
      continue;
    }
    const server = localServer(config.url);
    if (!server) continue;
    const engine = offered(instanceId, config.model ? [config.model] : []);
    if (!engine?.models.length) continue;
    direct.names.set(instanceId, engine.name);
    for (const model of engine.models) direct.models.add(key(server, model));
  }
  return direct;
}

function routedTo(id: string): string | null {
  const sep = id.indexOf(INJECT_SEP);
  const host = sep > 0 ? localHost(id.slice(0, sep)) : undefined;
  const server = host && localServer(host.baseUrl);
  return server ? key(server, id.slice(sep + INJECT_SEP.length)) : null;
}

type Listed = { instanceId: string; driverKind: string; displayName: string | undefined; models: { default: string; options: ReadonlyArray<{ id: string }> } };

export function localModelsOnce<E extends Listed>(engines: readonly E[], direct: DirectLocal): { engines: E[]; also?: string } {
  if (!direct.models.size) return { engines: [...engines] };
  const routes = new Map<string, Set<string>>();
  const listed = engines.map((engine) => {
    if (!ROUTED_THROUGH.has(engine.driverKind)) return engine;
    const options = engine.models.options.filter((option) => {
      const routed = routedTo(option.id);
      if (!routed || !direct.models.has(routed)) return true;
      const ids = routes.get(engine.instanceId) ?? new Set<string>();
      routes.set(engine.instanceId, ids.add(option.id.slice(0, option.id.indexOf(INJECT_SEP))));
      return false;
    });
    return options.length === engine.models.options.length ? engine : { ...engine, models: { ...engine.models, options } };
  });
  if (!routes.size) return { engines: listed };
  const names = [...new Set(direct.names.values())].join(" and ");
  const line = names ? `Local models are also listed under ${names}; Claude and Codex can still run them.` : undefined;
  return { engines: listed, ...(line ? { also: line } : {}) };
}
