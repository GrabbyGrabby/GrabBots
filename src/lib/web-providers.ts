import type { ConfigStatus, InstanceInfo } from "../state/store";

export const LOCAL_KEYS_STORAGE = "grabbots:local-keys";

export interface WebProviderSpec {
  instanceId: string;
  driverKind: string;
  displayName: string;
  keySlot: string;
  modelsUrl?: string;
  headers?: (key: string) => Record<string, string>;
  parseModels?: (data: unknown) => Array<{ id: string; label: string }>;
  chatUrl?: string;
  icon?: { preset: string };
  access?: "api" | "custom";
}

let inMemoryStorage: Record<string, string> = {};

export function readLocalKeys(): Record<string, string> {
  if (typeof localStorage === "undefined") {
    const raw = inMemoryStorage[LOCAL_KEYS_STORAGE];
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  }
  try {
    const raw = localStorage.getItem(LOCAL_KEYS_STORAGE);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function writeLocalKeys(keys: Record<string, string>): void {
  if (typeof localStorage === "undefined") {
    inMemoryStorage[LOCAL_KEYS_STORAGE] = JSON.stringify(keys);
    return;
  }
  try {
    localStorage.setItem(LOCAL_KEYS_STORAGE, JSON.stringify(keys));
  } catch {}
}

export function localConfigStatus(keys: Record<string, string>): ConfigStatus {
  const result: ConfigStatus = {
    vps: { configured: false, sshAlias: "" },
    rooms: { turnTimeoutMinutes: 60 },
    localVm: { mode: "shared", maxInstances: 1 },
    composio: { configured: false },
    box: { configured: false },
  };

  const keyMap: Record<string, keyof ConfigStatus> = {
    openaiApiKey: "openai",
    anthropicApiKey: "anthropic",
    xaiApiKey: "xai",
    openrouterApiKey: "openrouter",
    mistralApiKey: "mistral",
    cerebrasApiKey: "cerebras",
    groqApiKey: "groq",
    greenferenceApiKey: "greenference",
    modelgoApiKey: "modelgo",
    metaApiKey: "meta",
    deepseekApiKey: "deepseek",
    openaiCompatApiKey: "openaiCompat",
    tregApiKey: "treg",
    postizApiKey: "postiz",
    composioApiKey: "composio",
    boxToken: "box",
  };

  for (const [slot, cfgProp] of Object.entries(keyMap)) {
    const val = keys[slot];
    if (typeof val === "string" && val.trim().length > 0) {
      const last4 = val.trim().length > 4 ? val.trim().slice(-4) : val.trim();
      (result as unknown as Record<string, unknown>)[cfgProp] = { configured: true, last4 };
    }
  }

  return result;
}

export function getLocalOpenRouterKey(): string | null {
  try {
    if (typeof localStorage !== "undefined") {
      const directKey = localStorage.getItem("openrouterApiKey") || localStorage.getItem("openrouter") || localStorage.getItem("openrouter_api_key");
      if (directKey && directKey.trim().length > 0) return directKey.trim();
    }

    const keys = readLocalKeys();
    for (const k of ["openrouterApiKey", "openrouter", "openrouterKey", "openrouter_api_key", "openrouterDeciderKey", "openrouter_decider", "key", "apiKey"]) {
      if (typeof keys[k] === "string" && keys[k].trim().length > 0) return keys[k].trim();
    }
    for (const val of Object.values(keys)) {
      if (typeof val === "string" && (val.trim().startsWith("sk-or-") || val.trim().startsWith("sk-"))) return val.trim();
    }
  } catch {}
  return null;
}

export function getConfiguredProviderKey(provider: string): string | null {
  const keys = readLocalKeys();
  const directSlotMap: Record<string, string[]> = {
    openrouter: ["openrouterApiKey", "openrouter", "openrouter_api_key"],
    openai: ["openaiApiKey", "openai", "openai_api_key"],
    anthropic: ["anthropicApiKey", "anthropic", "anthropic_api_key"],
    xai: ["xaiApiKey", "xai", "xai_api_key"],
    gemini: ["geminiApiKey", "geminiTtsKey", "gemini_api_key", "gemini"],
    deepseek: ["deepseekApiKey", "deepseek", "deepseek_api_key"],
    mistral: ["mistralApiKey", "mistral"],
    cerebras: ["cerebrasApiKey", "cerebras"],
    groq: ["groqApiKey", "groq"],
    greenference: ["greenferenceApiKey", "greenference"],
    modelgo: ["modelgoApiKey", "modelgo"],
    meta: ["metaApiKey", "meta"],
    openaiCompat: ["openaiCompatApiKey", "openaiCompat"],
  };

  const candidateSlots = directSlotMap[provider] || [provider, `${provider}ApiKey`];
  for (const slot of candidateSlots) {
    if (typeof keys[slot] === "string" && keys[slot].trim().length > 0) {
      return keys[slot].trim();
    }
  }
  return null;
}

export const WEB_PROVIDER_SPECS: WebProviderSpec[] = [
  {
    instanceId: "openrouter",
    driverKind: "openai-compat",
    displayName: "OpenRouter (Free models)",
    keySlot: "openrouterApiKey",
    modelsUrl: "https://openrouter.ai/api/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string; name?: string }> };
      const all = (payload.data ?? [])
        .filter((m): m is { id: string; name?: string } => typeof m.id === "string" && m.id.length > 0)
        .map((m) => ({ id: m.id, label: m.name || m.id }));
      const free = all.filter((m) => m.id.endsWith(":free"));
      const paid = all.filter((m) => !m.id.endsWith(":free"));
      return [...free, ...paid];
    },
    icon: { preset: "openrouter" },
  },
  {
    instanceId: "openai",
    driverKind: "openai-compat",
    displayName: "OpenAI",
    keySlot: "openaiApiKey",
    modelsUrl: "https://api.openai.com/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string }> };
      return (payload.data ?? [])
        .filter((m): m is { id: string } => typeof m.id === "string" && (m.id.startsWith("gpt-") || m.id.startsWith("o1") || m.id.startsWith("o3") || m.id.startsWith("chatgpt-")))
        .map((m) => ({ id: m.id, label: m.id }));
    },
    icon: { preset: "openai" },
  },
  {
    instanceId: "claudeApi",
    driverKind: "claudeAgent",
    displayName: "Anthropic",
    keySlot: "anthropicApiKey",
    modelsUrl: "https://api.anthropic.com/v1/models",
    headers: (key) => ({
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string; display_name?: string }> };
      return (payload.data ?? [])
        .filter((m): m is { id: string; display_name?: string } => typeof m.id === "string" && m.id.length > 0)
        .map((m) => ({ id: m.id, label: m.display_name || m.id }));
    },
    icon: { preset: "anthropic" },
  },
  {
    instanceId: "gemini",
    driverKind: "openai-compat",
    displayName: "Google Gemini (Free tier)",
    keySlot: "geminiApiKey",
    modelsUrl: "https://generativelanguage.googleapis.com/v1beta/models",
    headers: (key) => ({ "x-goog-api-key": key }),
    parseModels: (data) => {
      const payload = data as { models?: Array<{ name?: string; displayName?: string }>; data?: Array<{ id?: string }> };
      const native = (payload.models ?? [])
        .filter((m): m is { name: string; displayName?: string } => typeof m.name === "string" && m.name.includes("gemini"))
        .map((m) => {
          const id = m.name.replace(/^models\//, "");
          return { id, label: m.displayName || id };
        });
      const legacy = (payload.data ?? [])
        .filter((m): m is { id: string } => typeof m.id === "string" && m.id.includes("gemini"))
        .map((m) => ({ id: m.id.replace(/^models\//, ""), label: m.id.replace(/^models\//, "") }));
      const merged = [...native, ...legacy];
      if (!merged.some((m) => m.id === "gemini-flash-latest")) {
        merged.unshift({ id: "gemini-flash-latest", label: "Gemini Flash Latest (Free)" });
      }
      return merged;
    },
    icon: { preset: "gemini" },
  },
  {
    instanceId: "groq",
    driverKind: "groq",
    displayName: "Groq (Free tier)",
    keySlot: "groqApiKey",
    modelsUrl: "https://api.groq.com/openai/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string }> };
      return (payload.data ?? [])
        .filter((m): m is { id: string } => typeof m.id === "string" && m.id.length > 0)
        .map((m) => ({ id: m.id, label: m.id }));
    },
    icon: { preset: "groq" },
  },
  {
    instanceId: "cerebras",
    driverKind: "cerebras",
    displayName: "Cerebras (Free tier)",
    keySlot: "cerebrasApiKey",
    modelsUrl: "https://api.cerebras.ai/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string }> };
      return (payload.data ?? [])
        .filter((m): m is { id: string } => typeof m.id === "string" && m.id.length > 0)
        .map((m) => ({ id: m.id, label: m.id }));
    },
    icon: { preset: "cerebras" },
  },
  {
    instanceId: "xaiApi",
    driverKind: "grok",
    displayName: "xAI (Grok)",
    keySlot: "xaiApiKey",
    modelsUrl: "https://api.x.ai/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string }> };
      return (payload.data ?? [])
        .filter((m): m is { id: string } => typeof m.id === "string" && m.id.length > 0)
        .map((m) => ({ id: m.id, label: m.id }));
    },
    icon: { preset: "xai" },
  },
  {
    instanceId: "deepseek",
    driverKind: "deepseekAgent",
    displayName: "DeepSeek",
    keySlot: "deepseekApiKey",
    modelsUrl: "https://api.deepseek.com/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parseModels: (data) => {
      const payload = data as { data?: Array<{ id?: string }> };
      return (payload.data ?? [])
        .filter((m): m is { id: string } => typeof m.id === "string" && m.id.length > 0)
        .map((m) => ({ id: m.id, label: m.id }));
    },
    icon: { preset: "deepseek" },
  },
  {
    instanceId: "openaiCompat",
    driverKind: "openai-compat",
    displayName: "OpenAI-compatible",
    keySlot: "openaiCompatApiKey",
    access: "custom",
    icon: { preset: "custom" },
  },
];

export function unconfiguredWebInstances(): InstanceInfo[] {
  return WEB_PROVIDER_SPECS.map((spec) => ({
    instanceId: spec.instanceId,
    driverKind: spec.driverKind,
    displayName: spec.displayName,
    icon: spec.icon as InstanceInfo["icon"],
    access: spec.access ?? "api",
    models: { default: "", options: [] },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: `API key required — add your ${spec.displayName} key in Settings → Keys.`,
    },
  }));
}

export async function probeSingleWebProvider(provider: string, customFetch?: typeof fetch): Promise<{ ok: boolean; models: string[]; error?: string }> {
  const fetcher = customFetch ?? (typeof window !== "undefined" ? window.fetch.bind(window) : fetch);
  const spec = WEB_PROVIDER_SPECS.find((s) => s.instanceId === provider || s.keySlot.startsWith(provider));
  if (!spec) {
    return { ok: false, models: [], error: `Unknown provider: ${provider}` };
  }

  const key = getConfiguredProviderKey(provider);
  if (!key) {
    return { ok: false, models: [], error: "No API key configured" };
  }

  if (!spec.modelsUrl || !spec.headers || !spec.parseModels) {
    return { ok: true, models: [] };
  }

  try {
    const res = await fetcher(spec.modelsUrl, {
      method: "GET",
      headers: spec.headers(key),
    });

    if (!res.ok) {
      return { ok: false, models: [], error: `HTTP ${res.status}: ${res.statusText}` };
    }

    const data = await res.json();
    const parsed = spec.parseModels(data);
    return { ok: true, models: parsed.map((p) => p.id) };
  } catch (err) {
    return { ok: false, models: [], error: err instanceof Error ? err.message : String(err) };
  }
}

export async function probeWebProviders(customFetch?: typeof fetch): Promise<InstanceInfo[]> {
  const fetcher = customFetch ?? (typeof window !== "undefined" ? window.fetch.bind(window) : fetch);
  const baseInstances = unconfiguredWebInstances();
  const keys = readLocalKeys();

  const results = await Promise.all(
    baseInstances.map(async (inst) => {
      const spec = WEB_PROVIDER_SPECS.find((s) => s.instanceId === inst.instanceId);
      if (!spec || !spec.modelsUrl || !spec.headers || !spec.parseModels) {
        return inst;
      }

      const key = keys[spec.keySlot] || getConfiguredProviderKey(spec.instanceId);
      if (!key) {
        return inst;
      }

      try {
        const res = await fetcher(spec.modelsUrl, {
          method: "GET",
          headers: spec.headers(key),
        });

        if (!res.ok) {
          return {
            ...inst,
            snapshot: {
              state: "unavailable" as const,
              authenticated: false,
              models: [],
              reason: `Validation error: HTTP ${res.status}`,
            },
          };
        }

        const data = await res.json();
        const parsed = spec.parseModels(data);
        const options = parsed.map((m) => ({ id: m.id, label: m.label, custom: false }));

        return {
          ...inst,
          models: {
            default: options[0]?.id ?? "",
            options,
          },
          snapshot: {
            state: "available" as const,
            authenticated: true,
            models: options.map((o) => o.id),
          },
        };
      } catch (err) {
        return {
          ...inst,
          snapshot: {
            state: "unavailable" as const,
            authenticated: false,
            models: [],
            reason: err instanceof Error ? err.message : "Failed to load models",
          },
        };
      }
    })
  );

  return results;
}

export async function enrichWithLocalOpenRouterModels(instances: unknown[]): Promise<unknown[]> {
  if (typeof window !== "undefined" && Boolean(window.ogb)) return instances;
  const key = getLocalOpenRouterKey();
  if (!key) return instances;

  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return instances;
    const payload = (await res.json()) as { data?: Array<{ id?: string; name?: string }> };
    const options = (payload.data ?? [])
      .filter((m): m is { id: string; name?: string } => typeof m.id === "string" && m.id.length > 0)
      .map((m) => ({ id: m.id, label: m.name || m.id, custom: false }));

    return (instances as Record<string, unknown>[]).map((inst) => {
      if (inst.instanceId !== "openrouter") return inst;
      return {
        ...inst,
        models: { default: options[0]?.id ?? "", options },
        snapshot: { state: "available", authenticated: true, models: options.map((o) => o.id) },
      };
    });
  } catch {
    return instances;
  }
}
