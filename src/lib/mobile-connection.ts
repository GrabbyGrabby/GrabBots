import { pairThroughRelay, RelayLink, relayRoute, type RelayRoute } from "./e2e/relay-link";
import { setRelayLink, type ServerLink } from "./relay-server";

const STORAGE_KEY = "grabbots:mobile-connection:v1";

export type SavedMobileConnection =
  | {
      mode: "http";
      origin: string;
      token: string;
      serverName?: string;
    }
  | {
      mode: "relay";
      descriptor: unknown;
      token: string;
      serverName?: string;
    };

export interface ParsedPairingTarget {
  origins: string[];
  credential: string;
  e2eDescriptor: unknown | null;
  relay: RelayRoute | null;
  displayOrigin: string;
}

class HttpServerLink implements ServerLink {
  readonly #origin: string;
  readonly #token: string;

  constructor(origin: string, token: string) {
    this.#origin = origin.replace(/\/+$/, "");
    this.#token = token;
  }

  async fetch(
    path: string,
    request?: { method?: string; headers?: Headers | Record<string, string>; body?: Uint8Array | null; signal?: AbortSignal },
  ): Promise<Response> {
    const plainHeaders: Record<string, string> = {};
    if (request?.headers) {
      const iter = request.headers instanceof Headers ? request.headers.entries() : Object.entries(request.headers);
      for (const [k, v] of iter) plainHeaders[k.toLowerCase()] = v;
    }
    if (!plainHeaders.authorization) {
      plainHeaders.authorization = `Bearer ${this.#token}`;
    }
    const url = path.startsWith("/") ? `${this.#origin}${path}` : path;
    const contentType = plainHeaders["content-type"] ?? "";
    const isBinary = /^(?:multipart\/|application\/octet-stream|image\/|audio\/|video\/)/i.test(contentType);
    // CapacitorHttp drops bodies with no Content-Type and serializes untyped Blobs as {}.
    const body = !request?.body
      ? undefined
      : isBinary
        ? new Blob([new Uint8Array(request.body)], contentType ? { type: contentType } : undefined)
        : new TextDecoder().decode(request.body);
    if (typeof body === "string" && !contentType) {
      plainHeaders["content-type"] = "application/json";
    }
    return fetch(url, {
      method: request?.method ?? "GET",
      headers: plainHeaders,
      body,
      signal: request?.signal,
    });
  }

  close(): void {}
}

function decodeBase64UrlJson(encoded: string): unknown {
  try {
    const padded = encoded.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (encoded.length % 4)) % 4);
    return JSON.parse(atob(padded)) as unknown;
  } catch {
    return null;
  }
}

function normalizeHttpOrigin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const u = new URL(candidate);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

export function isMarketingWebsiteOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === "grabots.fun" || host === "www.grabots.fun";
  } catch {
    return false;
  }
}

export function parsePairingInput(raw: string, fallbackOrigin = ""): ParsedPairingTarget | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (!/^https?:\/\//i.test(trimmed) && !/^grabbots:\/\//i.test(trimmed)) {
    const origin = normalizeHttpOrigin(fallbackOrigin);
    return {
      origins: origin ? [origin] : [],
      credential: trimmed,
      e2eDescriptor: null,
      relay: null,
      displayOrigin: origin ?? "",
    };
  }

  try {
    const u = new URL(trimmed);
    const origins: string[] = [];
    const pushOrigin = (val: string | null | undefined) => {
      if (!val) return;
      const norm = normalizeHttpOrigin(val);
      if (norm && !origins.includes(norm)) origins.push(norm);
    };

    if (u.protocol === "grabbots:") {
      const endpointsParam = u.searchParams.get("endpoints");
      if (endpointsParam) {
        const list = decodeBase64UrlJson(endpointsParam);
        if (Array.isArray(list)) {
          for (const ep of list) {
            if (ep && typeof ep === "object" && typeof (ep as { url?: unknown }).url === "string") {
              pushOrigin((ep as { url: string }).url);
            }
          }
        }
      }
      pushOrigin(u.searchParams.get("address"));
      const hostsParam = u.searchParams.get("hosts");
      const addr = u.searchParams.get("address") ?? "";
      const portMatch = /:(\d+)$/.exec(addr);
      if (hostsParam && portMatch) {
        for (const h of hostsParam.split(",")) {
          pushOrigin(`${h.trim()}:${portMatch[1]}`);
        }
      }
    } else {
      pushOrigin(u.origin);
    }

    if (fallbackOrigin) pushOrigin(fallbackOrigin);

    let credential = u.searchParams.get("token") ?? u.searchParams.get("code") ?? "";
    if (!credential && u.hash) {
      const hp = new URLSearchParams(u.hash.replace(/^#/, ""));
      credential = hp.get("token") ?? hp.get("code") ?? "";
    }

    const e2eParam = u.searchParams.get("e2e");
    const e2eDescriptor = e2eParam ? decodeBase64UrlJson(e2eParam) : null;
    const relay = e2eDescriptor ? relayRoute(e2eDescriptor) : null;

    return {
      origins,
      credential: credential.trim(),
      e2eDescriptor,
      relay,
      displayOrigin: origins[0] ?? "",
    };
  } catch {
    return null;
  }
}

export function saveMobileConnection(conn: SavedMobileConnection): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conn));
  } catch {}
}

export function loadMobileConnection(): SavedMobileConnection | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedMobileConnection | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.mode === "http" && typeof parsed.origin === "string" && typeof parsed.token === "string") {
      return parsed;
    }
    if (parsed.mode === "relay" && typeof parsed.token === "string" && parsed.descriptor) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearMobileConnection(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  setRelayLink(null);
}

export function restoreMobileLink(): boolean {
  const conn = loadMobileConnection();
  if (!conn) return false;
  if (conn.mode === "http") {
    setRelayLink(new HttpServerLink(conn.origin, conn.token));
    return true;
  }
  const route = relayRoute(conn.descriptor);
  if (!route) return false;
  setRelayLink(new RelayLink(route, conn.token));
  return true;
}

async function tryHttpPairOrigin(
  origin: string,
  credential: string,
  label: string,
  attemptId: string,
): Promise<{ ok: true; token: string; serverName?: string } | { ok: false; error: string }> {
  if (isMarketingWebsiteOrigin(origin)) {
    return {
      ok: false,
      error: "This QR points to the GrabBots website, not a running desktop or server host.",
    };
  }

  // Try standalone server route `/api/auth/pair` first (returns bearer token when cookie: false).
  try {
    const res = await fetch(`${origin}/api/auth/pair`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: credential, label, cookie: false, attemptId }),
    });
    const body = (await res.json().catch(() => ({}))) as { token?: unknown; error?: unknown };
    if (res.ok && typeof body.token === "string" && body.token) {
      return { ok: true, token: body.token };
    }
    if (res.status !== 404 && res.status !== 405) {
      const msg = typeof body.error === "string" ? body.error : `Pairing failed (${res.status})`;
      // Fall through to companion `/api/pair` if token starts with `omb_pair_`.
      if (!credential.startsWith("omb_pair_")) {
        return { ok: false, error: msg };
      }
    }
  } catch {
    // Continue to companion `/api/pair`.
  }

  // Try desktop companion sidecar `/api/pair`.
  try {
    const res = await fetch(`${origin}/api/pair`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ credential, code: credential, deviceName: label, pairRequestId: attemptId }),
    });
    const body = (await res.json().catch(() => ({}))) as { token?: unknown; serverName?: unknown; error?: unknown };
    if (res.ok && typeof body.token === "string" && body.token) {
      return {
        ok: true,
        token: body.token,
        serverName: typeof body.serverName === "string" ? body.serverName : undefined,
      };
    }
    return {
      ok: false,
      error: typeof body.error === "string" ? body.error : `Pairing refused (${res.status})`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Host unreachable on this network",
    };
  }
}

export async function pairMobileTarget(
  target: ParsedPairingTarget,
  label: string,
  attemptId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!target.credential) {
    return { ok: false, error: "No pairing code or token found in QR code." };
  }

  let lastError = "Could not reach your GrabBots host.";

  // 1. Try direct LAN / server HTTP origins first (fastest when on same Wi-Fi).
  for (const origin of target.origins) {
    const res = await tryHttpPairOrigin(origin, target.credential, label, attemptId);
    if (res.ok) {
      const conn: SavedMobileConnection = {
        mode: "http",
        origin,
        token: res.token,
        serverName: res.serverName,
      };
      saveMobileConnection(conn);
      setRelayLink(new HttpServerLink(origin, res.token));
      return { ok: true };
    }
    lastError = res.error;
  }

  // 2. Fallback to E2E encrypted Relay when phone is away from LAN.
  if (target.relay) {
    try {
      const paired = await pairThroughRelay(target.relay, target.credential, label);
      const descriptor = paired.descriptor ?? target.e2eDescriptor;
      const route = relayRoute(descriptor) ?? target.relay;
      saveMobileConnection({
        mode: "relay",
        descriptor,
        token: paired.token,
        serverName: paired.serverName,
      });
      setRelayLink(new RelayLink(route, paired.token));
      return { ok: true };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Relay pairing failed";
    }
  }

  return { ok: false, error: lastError };
}
