import { describe, expect, it, beforeEach } from "vitest";
import {
  isLoopbackHostname,
  isCloudflareWorkerHost,
  isLocalPcHost,
  probeHostEnvironment,
  resetHostEnvironmentCache,
} from "./host-environment";
import {
  unconfiguredWebInstances,
  readLocalKeys,
  writeLocalKeys,
  localConfigStatus,
  getLocalOpenRouterKey,
  getConfiguredProviderKey,
  probeSingleWebProvider,
  probeWebProviders,
} from "./web-providers";
import { parseGrabbotPage, saveLocalAppPage, getLocalAppPage } from "./web-chat";
import { fetchAppDocument, appDownloadPath } from "../components/app/app-api";

describe("host-environment", () => {
  beforeEach(() => {
    resetHostEnvironmentCache();
  });

  it("identifies loopback hostnames", () => {
    expect(isLoopbackHostname("localhost")).toBe(true);
    expect(isLoopbackHostname("127.0.0.1")).toBe(true);
    expect(isLoopbackHostname("::1")).toBe(true);
    expect(isLoopbackHostname("[::1]")).toBe(true);
    expect(isLoopbackHostname("app.localhost")).toBe(true);
    expect(isLoopbackHostname("grabbots.dev")).toBe(false);
  });

  it("probes and recognizes Cloudflare Worker environment", async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          version: "0.1.177",
          platform: "cloudflare-workers",
          label: "GrabBots Web",
        }),
        { headers: { "content-type": "application/json" } }
      );

    const state = await probeHostEnvironment(mockFetch as unknown as typeof fetch);
    expect(state.isCloudflareWorker).toBe(true);
    expect(state.isLocalPc).toBe(false);
    expect(state.isStandaloneWeb).toBe(true);
    expect(isCloudflareWorkerHost()).toBe(true);
    expect(isLocalPcHost()).toBe(false);
  });

  it("probes and recognizes Local PC server environment", async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          environmentId: "env-local-123",
          label: "Local PC",
          platform: "win32",
          version: "0.1.177",
          capabilities: { remoteSessions: true },
        }),
        { headers: { "content-type": "application/json" } }
      );

    const state = await probeHostEnvironment(mockFetch as unknown as typeof fetch);
    expect(state.isCloudflareWorker).toBe(false);
    expect(state.isLocalPc).toBe(true);
    expect(state.isStandaloneWeb).toBe(false);
    expect(isCloudflareWorkerHost()).toBe(false);
    expect(isLocalPcHost()).toBe(true);
  });
});

describe("web-providers (zero mock models)", () => {
  beforeEach(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  it("returns unconfigured real provider templates with zero mock models", () => {
    const instances = unconfiguredWebInstances();
    expect(instances.length).toBeGreaterThanOrEqual(6);

    for (const inst of instances) {
      expect(inst.models.options).toEqual([]);
      expect(inst.snapshot.state).toBe("unavailable");
      expect(inst.snapshot.authenticated).toBe(false);
    }
  });

  it("reads and writes local keys and maps config status", () => {
    writeLocalKeys({
      openrouterApiKey: "sk-or-v1-abcdef123456",
      anthropicApiKey: "sk-ant-test-9999",
    });

    const keys = readLocalKeys();
    expect(keys.openrouterApiKey).toBe("sk-or-v1-abcdef123456");
    expect(getLocalOpenRouterKey()).toBe("sk-or-v1-abcdef123456");
    expect(getConfiguredProviderKey("anthropic")).toBe("sk-ant-test-9999");

    const status = localConfigStatus(keys);
    expect(status.openrouter?.configured).toBe(true);
    expect(status.openrouter?.last4).toBe("3456");
    expect(status.anthropic?.configured).toBe(true);
    expect(status.anthropic?.last4).toBe("9999");
    expect(status.openai?.configured).toBeFalsy();
  });

  it("probes live endpoint and rejects invalid keys or network errors without mock models", async () => {
    const mockFetch = async () =>
      new Response(JSON.stringify({ error: { message: "Invalid API Key" } }), {
        status: 401,
        statusText: "Unauthorized",
      });

    writeLocalKeys({ openrouterApiKey: "sk-or-invalid" });
    const res = await probeSingleWebProvider("openrouter", mockFetch as unknown as typeof fetch);
    expect(res.ok).toBe(false);
    expect(res.models).toEqual([]);

    const instances = await probeWebProviders(mockFetch as unknown as typeof fetch);
    const orInst = instances.find((i) => i.instanceId === "openrouter");
    expect(orInst?.snapshot.authenticated).toBe(false);
    expect(orInst?.snapshot.state).toBe("unavailable");
    expect(orInst?.models.options).toEqual([]);
  });
});

describe("web-chat and grabbot-page parsing", () => {
  it("parses <grabbot-page> into an app payload and stores document", () => {
    const input = `Here is your tool:
<grabbot-page title="Mortgage Calculator">
<!DOCTYPE html>
<html>
<body><h1>Calculator</h1></body>
</html>
</grabbot-page>
Enjoy using it!`;

    const parsed = parseGrabbotPage(input, "thread-1", "msg-1");
    expect(parsed.isApp).toBe(true);
    expect(parsed.appPayload?.title).toBe("Mortgage Calculator");
    expect(parsed.appPayload?.source).toBe("html");
    expect(parsed.cleanText).toContain("Here is your tool:");
    expect(parsed.cleanText).toContain("Enjoy using it!");

    const stored = getLocalAppPage("thread-1", "msg-1");
    expect(stored?.title).toBe("Mortgage Calculator");
    expect(stored?.html).toContain("<h1>Calculator</h1>");
  });

  it("serves local page via fetchAppDocument and appDownloadPath", async () => {
    saveLocalAppPage({
      appId: "app-msg-2",
      threadId: "thread-2",
      messageId: "msg-2",
      title: "Test Page",
      html: "<html><body>Hello</body></html>",
      rev: 0,
      revs: ["<html><body>Hello</body></html>"],
      updatedAt: Date.now(),
    });

    const doc = await fetchAppDocument("thread-2", "msg-2");
    expect(doc.v).toBe(1);
    expect(doc.srcdoc).toContain("Hello");

    const dl = appDownloadPath("thread-2", "msg-2", 0);
    expect(dl.startsWith("data:text/html;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(dl)).toContain("Hello");
  });
});
