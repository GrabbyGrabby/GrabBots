import type { EnvironmentDescriptor } from "../../packages/phone-protocol/src/environment";

export interface HostEnvironmentState {
  descriptor: EnvironmentDescriptor | null;
  isCloudflareWorker: boolean;
  isLocalPc: boolean;
  isStandaloneWeb: boolean;
  probed: boolean;
}

let cachedEnvironmentState: HostEnvironmentState | null = null;
let pendingProbe: Promise<HostEnvironmentState> | null = null;

export function isLoopbackHostname(hostname?: string): boolean {
  const host = (hostname ?? (typeof window !== "undefined" ? window.location.hostname : "")).toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]" || host.endsWith(".localhost");
}

export function resetHostEnvironmentCache(): void {
  cachedEnvironmentState = null;
  pendingProbe = null;
}

export function getCachedHostEnvironment(): HostEnvironmentState | null {
  return cachedEnvironmentState;
}

export function isCloudflareWorkerHost(): boolean {
  if (cachedEnvironmentState) {
    return cachedEnvironmentState.isCloudflareWorker;
  }
  return false;
}

export function isCapacitorNative(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function isLocalPcHost(): boolean {
  if (isCapacitorNative()) {
    return false;
  }
  if (cachedEnvironmentState) {
    return cachedEnvironmentState.isLocalPc;
  }
  if (typeof window !== "undefined" && Boolean(window.ogb)) {
    return true;
  }
  if (typeof window !== "undefined" && isLoopbackHostname(window.location.hostname)) {
    return true;
  }
  return false;
}

export function isStandaloneWebHost(): boolean {
  if (cachedEnvironmentState) {
    return cachedEnvironmentState.isStandaloneWeb;
  }
  return !isLocalPcHost();
}

export async function probeHostEnvironment(customFetch?: typeof fetch): Promise<HostEnvironmentState> {
  if (cachedEnvironmentState) {
    return cachedEnvironmentState;
  }
  if (pendingProbe) {
    return pendingProbe;
  }

  const doProbe = async (): Promise<HostEnvironmentState> => {
    const fetcher = customFetch ?? (typeof window !== "undefined" ? window.fetch.bind(window) : undefined);
    if (!fetcher) {
      const fallback: HostEnvironmentState = {
        descriptor: null,
        isCloudflareWorker: false,
        isLocalPc: true,
        isStandaloneWeb: false,
        probed: true,
      };
      cachedEnvironmentState = fallback;
      return fallback;
    }

    if (typeof window !== "undefined" && Boolean(window.ogb)) {
      const state: HostEnvironmentState = {
        descriptor: null,
        isCloudflareWorker: false,
        isLocalPc: true,
        isStandaloneWeb: false,
        probed: true,
      };
      cachedEnvironmentState = state;
      return state;
    }

    try {
      const response = await fetcher("/.well-known/grabbots/environment", {
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const isLoopback = typeof window !== "undefined" && isLoopbackHostname(window.location.hostname);
        const state: HostEnvironmentState = {
          descriptor: null,
          isCloudflareWorker: false,
          isLocalPc: isLoopback,
          isStandaloneWeb: !isLoopback,
          probed: true,
        };
        cachedEnvironmentState = state;
        return state;
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const isLoopback = typeof window !== "undefined" && isLoopbackHostname(window.location.hostname);
        const state: HostEnvironmentState = {
          descriptor: null,
          isCloudflareWorker: false,
          isLocalPc: isLoopback,
          isStandaloneWeb: !isLoopback,
          probed: true,
        };
        cachedEnvironmentState = state;
        return state;
      }

      const raw = await response.json();
      const descriptor = raw as EnvironmentDescriptor & { platform?: string };

      const isCf = (descriptor as { platform?: string }).platform === "cloudflare-workers";
      const isLocal = !isCf && (
        Boolean(descriptor.environmentId) ||
        descriptor.capabilities?.remoteSessions === true ||
        (typeof window !== "undefined" && isLoopbackHostname(window.location.hostname))
      );

      const state: HostEnvironmentState = {
        descriptor,
        isCloudflareWorker: isCf,
        isLocalPc: isLocal,
        isStandaloneWeb: isCf || !isLocal,
        probed: true,
      };
      cachedEnvironmentState = state;
      return state;
    } catch {
      const isLoopback = typeof window !== "undefined" && isLoopbackHostname(window.location.hostname);
      const state: HostEnvironmentState = {
        descriptor: null,
        isCloudflareWorker: false,
        isLocalPc: isLoopback,
        isStandaloneWeb: !isLoopback,
        probed: true,
      };
      cachedEnvironmentState = state;
      return state;
    } finally {
      pendingProbe = null;
    }
  };

  pendingProbe = doProbe();
  return pendingProbe;
}
