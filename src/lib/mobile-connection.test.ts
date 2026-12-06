import { afterEach, describe, expect, it, vi } from "vitest";

import { clearMobileConnection, restoreMobileLink, saveMobileConnection } from "./mobile-connection";
import { serverFetch, setRelayLink } from "./relay-server";

describe("HttpServerLink (mobile-connection)", () => {
  afterEach(() => {
    clearMobileConnection();
    setRelayLink(null);
    vi.unstubAllGlobals();
  });

  function installSavedHttpLink() {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    });
    saveMobileConnection({ mode: "http", origin: "http://192.168.1.10:3001/", token: "tok_mobile_123" });
    expect(restoreMobileLink()).toBe(true);
  }

  it("serializes JSON POST bodies as plain UTF-8 strings with plain object headers", async () => {
    installSavedHttpLink();
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);

    await serverFetch("/api/bots/bot-1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "hello", threadId: "thread-1" }),
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://192.168.1.10:3001/api/bots/bot-1/messages");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      authorization: "Bearer tok_mobile_123",
      "content-type": "application/json",
    });
    expect(init.headers).not.toBeInstanceOf(Headers);
    expect(typeof init.body).toBe("string");
    expect(JSON.parse(init.body as string)).toEqual({ text: "hello", threadId: "thread-1" });
  });

  it("sets a default JSON content-type when Uint8Array payload has none and keeps DELETE bodies", async () => {
    installSavedHttpLink();
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);

    await serverFetch("/api/bots/b1/setup-request", {
      method: "DELETE",
      body: new TextEncoder().encode(JSON.stringify({ threadId: "t1" })),
    });

    const [, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe("DELETE");
    expect((init.headers as Record<string, string>)["content-type"]).toBe("application/json");
    expect(init.body).toBe('{"threadId":"t1"}');
  });

  it("preserves a typed Blob for binary uploads and omits body on GET", async () => {
    installSavedHttpLink();
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);

    await serverFetch("/api/bots", { method: "GET" });
    const [getUrl, getInit] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(getUrl).toBe("http://192.168.1.10:3001/api/bots");
    expect(getInit.body).toBeUndefined();

    await serverFetch("/api/attachments", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: new Uint8Array([1, 2, 3, 4]),
    });
    const [, postInit] = fetchSpy.mock.calls[1] as unknown as [string, RequestInit];
    expect(postInit.body).toBeInstanceOf(Blob);
    expect((postInit.body as Blob).type).toBe("application/octet-stream");
  });
});
