import { createHash, createPublicKey, timingSafeEqual, verify, type KeyObject } from "node:crypto";
import { DurableObject } from "cloudflare:workers";

export interface Env {
  RELAY_HUB: DurableObjectNamespace<RelayHub>;
  CONTROL_PLANE_KEYS_URL?: string;
  RELAY_TOKEN_KEYS?: string;
}

const SUBPROTOCOL = "omb-relay.v1";
const MAX_TOKEN_CHARS = 2048;
const TOKEN_LIFETIME_S = 12 * 60 * 60;
const ADMISSION_MAX = 100;
const HOST_SESSIONS_MAX = 64;
const OPEN_DEADLINE_MS = 15_000;
const KEYS_TTL_MS = 5 * 60 * 1_000;
const B64U = /^[A-Za-z0-9_-]*$/;
const KID = /^k[0-9]{1,3}$/;
const NO_MATCH = new Uint8Array(32);
const PASS_THROUGH_CODES = new Set([1000, 1001, 4000, 4001, 4002]);

const Close = {
  Malformed: 4400,
  TokenInvalid: 4401,
  NotFound: 4404,
  NoDataSocket: 4408,
  Replaced: 4409,
  Limited: 4429,
} as const;

function decodeB64u(text: unknown, bytes?: number, maxChars = 4096): Uint8Array | undefined {
  if (typeof text !== "string" || text.length > maxChars || !B64U.test(text)) return undefined;
  const buf = Buffer.from(text, "base64url");
  if (buf.toString("base64url") !== text) return undefined;
  if (bytes !== undefined && buf.length !== bytes) return undefined;
  return new Uint8Array(buf);
}

function encodeB64u(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

function sha256(data: Uint8Array): Uint8Array {
  return new Uint8Array(createHash("sha256").update(data).digest());
}

function parseObject(text: string): Record<string, unknown> | undefined {
  try {
    const v = JSON.parse(text) as unknown;
    return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

function constantTimeAdmitted(set: Uint8Array[], admHash: Uint8Array): boolean {
  let found = 0;
  for (let i = 0; i < ADMISSION_MAX; i++) {
    const candidate = set[i] ?? NO_MATCH;
    const eq = timingSafeEqual(candidate, admHash) ? 1 : 0;
    found |= eq & (i < set.length ? 1 : 0);
  }
  return found === 1;
}

function verifyRelayToken(
  token: unknown,
  keys: ReadonlyMap<string, KeyObject>,
  nowSeconds: number,
  expectHid?: string,
): { ok: true; hidText: string; exp: number } | { ok: false } {
  if (typeof token !== "string" || token.length > MAX_TOKEN_CHARS) return { ok: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false };
  const [body, sigText] = parts as [string, string];
  const payloadBytes = decodeB64u(body, undefined, MAX_TOKEN_CHARS);
  const sig = decodeB64u(sigText, 64);
  if (!payloadBytes || !sig) return { ok: false };
  const payload = parseObject(Buffer.from(payloadBytes).toString("utf8"));
  if (!payload || payload.v !== 1 || typeof payload.kid !== "string" || !KID.test(payload.kid)) return { ok: false };
  const key = keys.get(payload.kid);
  if (!key) return { ok: false };
  if (!verify(null, Buffer.from(body, "ascii"), key, Buffer.from(sig))) return { ok: false };
  const hid = decodeB64u(payload.hid, 16);
  const { iid, iat, exp } = payload;
  if (!hid || typeof iid !== "string" || iid.length === 0 || iid.length > 64) return { ok: false };
  if (!Number.isSafeInteger(iat) || !Number.isSafeInteger(exp)) return { ok: false };
  if ((exp as number) <= (iat as number) || (exp as number) - (iat as number) > TOKEN_LIFETIME_S) return { ok: false };
  if (nowSeconds >= (exp as number)) return { ok: false };
  if (expectHid !== undefined && payload.hid !== expectHid) return { ok: false };
  return { ok: true, hidText: payload.hid as string, exp: exp as number };
}

function parseKeysRecord(raw: Record<string, unknown>): Map<string, KeyObject> {
  const keys = new Map<string, KeyObject>();
  for (const [kid, val] of Object.entries(raw)) {
    if (!KID.test(kid) || !decodeB64u(val, 32)) continue;
    keys.set(kid, createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: val as string }, format: "jwk" }));
  }
  return keys;
}

function closeSafe(ws: WebSocket | undefined, code: number): void {
  if (!ws) return;
  try {
    ws.close(code === 1005 || code === 1006 ? 1000 : code);
  } catch {}
}

function sendJson(ws: WebSocket, payload: unknown): void {
  try {
    ws.send(JSON.stringify(payload));
  } catch {}
}

interface PendingOrSplicedSession {
  sid: string;
  admHash: Uint8Array;
  phone: WebSocket;
  data?: WebSocket;
  timer?: ReturnType<typeof setTimeout>;
  state: "pending" | "spliced" | "closed";
}

interface HostEntry {
  hidText: string;
  control?: WebSocket;
  admission: Uint8Array[];
  sessions: Map<string, PendingOrSplicedSession>;
}

export class RelayHub extends DurableObject<Env> {
  private readonly hosts = new Map<string, HostEntry>();
  private cachedKeys: { at: number; map: Map<string, KeyObject> } | null = null;

  private async getTokenKeys(): Promise<Map<string, KeyObject>> {
    if (this.env.RELAY_TOKEN_KEYS) {
      const parsed = parseObject(this.env.RELAY_TOKEN_KEYS);
      if (parsed) return parseKeysRecord(parsed);
    }
    const now = Date.now();
    if (this.cachedKeys && now - this.cachedKeys.at < KEYS_TTL_MS && this.cachedKeys.map.size > 0) {
      return this.cachedKeys.map;
    }
    const url = this.env.CONTROL_PLANE_KEYS_URL ?? "https://accounts.grabots.fun/v1/relay/keys";
    const resp = await fetch(url);
    if (resp.ok) {
      const obj = (await resp.json().catch(() => null)) as Record<string, unknown> | null;
      if (obj && typeof obj === "object") {
        const map = parseKeysRecord(obj);
        if (map.size > 0) {
          this.cachedKeys = { at: now, map };
          return map;
        }
      }
    }
    return this.cachedKeys?.map ?? new Map();
  }

  private entry(hidText: string): HostEntry {
    let e = this.hosts.get(hidText);
    if (!e) {
      e = { hidText, admission: [], sessions: new Map() };
      this.hosts.set(hidText, e);
    }
    return e;
  }

  private release(entry: HostEntry): void {
    if (!entry.control && entry.sessions.size === 0 && this.hosts.get(entry.hidText) === entry) {
      this.hosts.delete(entry.hidText);
    }
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const node = url.hostname;
    if (request.method === "GET" && url.pathname === "/healthz") {
      return new Response(JSON.stringify({ ok: true, node }), {
        status: 200,
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }

    const upgrade = request.headers.get("upgrade")?.toLowerCase();
    if (upgrade !== "websocket") {
      return new Response(null, { status: 404 });
    }
    const offered = request.headers.get("sec-websocket-protocol") ?? "";
    const hasSubprotocol = offered.split(",").some((p) => p.trim() === SUBPROTOCOL);
    if (!hasSubprotocol) {
      return new Response(null, { status: 400 });
    }
    if (url.pathname !== "/v1/host" && url.pathname !== "/v1/host/data" && url.pathname !== "/v1/phone") {
      return new Response(null, { status: 404 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();

    if (url.pathname === "/v1/host") {
      this.attachHostControl(server, node);
    } else if (url.pathname === "/v1/host/data") {
      this.attachHostData(server);
    } else {
      this.attachPhone(server);
    }

    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { "sec-websocket-protocol": SUBPROTOCOL },
    });
  }

  private attachHostControl(ws: WebSocket, node: string): void {
    let bound: HostEntry | null = null;
    let expiryTimer: ReturnType<typeof setTimeout> | undefined;

    const armExpiry = (expSeconds: number) => {
      if (expiryTimer) clearTimeout(expiryTimer);
      const delayMs = Math.max(0, expSeconds * 1000 - Date.now());
      expiryTimer = setTimeout(() => {
        closeSafe(ws, Close.TokenInvalid);
      }, Math.min(delayMs, 2_147_483_647));
    };

    ws.addEventListener("close", () => {
      if (expiryTimer) clearTimeout(expiryTimer);
      if (bound && bound.control === ws) {
        bound.control = undefined;
        bound.admission = [];
        this.release(bound);
      }
    });

    ws.addEventListener("message", async (ev) => {
      if (typeof ev.data !== "string") {
        closeSafe(ws, Close.Malformed);
        return;
      }
      const msg = parseObject(ev.data);
      if (!msg) {
        closeSafe(ws, Close.Malformed);
        return;
      }

      if (!bound) {
        if (msg.t !== "auth" || msg.v !== 1 || typeof msg.token !== "string") {
          closeSafe(ws, Close.Malformed);
          return;
        }
        const keys = await this.getTokenKeys();
        const checked = verifyRelayToken(msg.token, keys, Math.floor(Date.now() / 1000));
        if (!checked.ok) {
          closeSafe(ws, Close.TokenInvalid);
          return;
        }
        const entry = this.entry(checked.hidText);
        const prev = entry.control;
        entry.control = ws;
        entry.admission = [];
        bound = entry;
        if (prev && prev !== ws) closeSafe(prev, Close.Replaced);
        armExpiry(checked.exp);
        sendJson(ws, { t: "hello", v: 1, node, sessionsMax: HOST_SESSIONS_MAX });
        return;
      }

      if (bound.control !== ws) return;

      if (msg.t === "auth" && msg.v === 1 && typeof msg.token === "string") {
        const keys = await this.getTokenKeys();
        const checked = verifyRelayToken(msg.token, keys, Math.floor(Date.now() / 1000), bound.hidText);
        if (!checked.ok) {
          closeSafe(ws, Close.TokenInvalid);
          return;
        }
        armExpiry(checked.exp);
        sendJson(ws, { t: "hello", v: 1, node, sessionsMax: HOST_SESSIONS_MAX });
        return;
      }

      if (msg.t === "admit" && Array.isArray(msg.set) && msg.set.length <= ADMISSION_MAX) {
        const nextSet: Uint8Array[] = [];
        const seen = new Set<string>();
        for (const item of msg.set) {
          const decoded = decodeB64u(item, 32);
          if (!decoded) {
            closeSafe(ws, Close.Malformed);
            return;
          }
          if (seen.has(item as string)) continue;
          seen.add(item as string);
          nextSet.push(decoded);
        }
        bound.admission = nextSet;
        for (const sess of bound.sessions.values()) {
          if (!constantTimeAdmitted(bound.admission, sess.admHash)) {
            this.endSession(bound, sess, Close.NotFound);
          }
        }
        return;
      }

      closeSafe(ws, Close.Malformed);
    });
  }

  private endSession(entry: HostEntry, sess: PendingOrSplicedSession, code: number): void {
    if (sess.state === "closed") return;
    sess.state = "closed";
    if (sess.timer) clearTimeout(sess.timer);
    entry.sessions.delete(sess.sid);
    this.release(entry);
    const outCode = PASS_THROUGH_CODES.has(code) ? code : code >= 4400 ? code : 1000;
    closeSafe(sess.phone, outCode);
    closeSafe(sess.data, outCode);
  }

  private attachPhone(ws: WebSocket): void {
    let boundEntry: HostEntry | null = null;
    let boundSess: PendingOrSplicedSession | null = null;

    ws.addEventListener("close", (ev) => {
      if (boundEntry && boundSess) {
        this.endSession(boundEntry, boundSess, ev.code || 1000);
      }
    });

    ws.addEventListener("message", (ev) => {
      if (!boundSess) {
        if (typeof ev.data !== "string") {
          closeSafe(ws, Close.Malformed);
          return;
        }
        const msg = parseObject(ev.data);
        if (!msg || msg.t !== "phone" || msg.v !== 1 || typeof msg.hid !== "string") {
          closeSafe(ws, Close.Malformed);
          return;
        }
        const hid = decodeB64u(msg.hid, 16);
        const adm = decodeB64u(msg.adm, 32);
        if (!hid || !adm) {
          closeSafe(ws, Close.Malformed);
          return;
        }
        const admHash = sha256(adm);
        const entry = this.hosts.get(msg.hid);
        if (!entry?.control || !constantTimeAdmitted(entry.admission, admHash)) {
          closeSafe(ws, Close.NotFound);
          return;
        }
        if (entry.sessions.size >= HOST_SESSIONS_MAX) {
          closeSafe(ws, Close.Limited);
          return;
        }
        const rand = new Uint8Array(16);
        crypto.getRandomValues(rand);
        const sid = encodeB64u(rand);
        const sess: PendingOrSplicedSession = { sid, admHash, phone: ws, state: "pending" };
        sess.timer = setTimeout(() => {
          this.endSession(entry, sess, Close.NoDataSocket);
        }, OPEN_DEADLINE_MS);
        entry.sessions.set(sid, sess);
        boundEntry = entry;
        boundSess = sess;
        sendJson(entry.control, { t: "open", sid });
        return;
      }

      if (boundSess.state !== "spliced" || typeof ev.data === "string") {
        if (boundEntry) this.endSession(boundEntry, boundSess, Close.Malformed);
        return;
      }
      try {
        boundSess.data?.send(ev.data);
      } catch {
        if (boundEntry) this.endSession(boundEntry, boundSess, 1001);
      }
    });
  }

  private attachHostData(ws: WebSocket): void {
    let boundEntry: HostEntry | null = null;
    let boundSess: PendingOrSplicedSession | null = null;

    ws.addEventListener("close", (ev) => {
      if (boundEntry && boundSess) {
        this.endSession(boundEntry, boundSess, ev.code || 1000);
      }
    });

    ws.addEventListener("message", async (ev) => {
      if (!boundSess) {
        if (typeof ev.data !== "string") {
          closeSafe(ws, Close.Malformed);
          return;
        }
        const msg = parseObject(ev.data);
        if (!msg || msg.t !== "data" || msg.v !== 1 || typeof msg.token !== "string" || !decodeB64u(msg.sid, 16)) {
          closeSafe(ws, Close.Malformed);
          return;
        }
        const keys = await this.getTokenKeys();
        const checked = verifyRelayToken(msg.token, keys, Math.floor(Date.now() / 1000));
        if (!checked.ok) {
          closeSafe(ws, Close.TokenInvalid);
          return;
        }
        const entry = this.hosts.get(checked.hidText);
        const sess = entry?.sessions.get(msg.sid as string);
        if (!entry || !sess || sess.state !== "pending") {
          closeSafe(ws, Close.NotFound);
          return;
        }
        if (sess.timer) clearTimeout(sess.timer);
        sess.data = ws;
        sess.state = "spliced";
        boundEntry = entry;
        boundSess = sess;
        sendJson(sess.phone, { t: "ready" });
        return;
      }

      if (boundSess.state !== "spliced" || typeof ev.data === "string") {
        if (boundEntry) this.endSession(boundEntry, boundSess, Close.Malformed);
        return;
      }
      try {
        boundSess.phone.send(ev.data);
      } catch {
        if (boundEntry) this.endSession(boundEntry, boundSess, 1001);
      }
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const stub = env.RELAY_HUB.get(env.RELAY_HUB.idFromName("relay-hub"));
    return stub.fetch(request);
  },
};
