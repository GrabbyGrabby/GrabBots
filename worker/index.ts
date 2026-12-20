export interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const SEED_BOTS = [
  {
    id: "zeus",
    threadId: "thread-zeus",
    name: "Zeus",
    title: "Chief of Staff",
    description: "Coordinates tasks and routes multi-step work across your squad.",
    notifications: false,
    color: "blue",
    mascotBody: "bunny",
    chiefOfStaff: true,
    defaultBot: true,
    unread: false,
    modelSelection: { instanceId: "", model: "" },
    messages: [
      { id: "m-zeus-1", role: "bot", kind: "text", text: "Zeus ready. Ask me anything or delegate to Kraken, Knull, or Xerxes.", at: Date.now() },
    ],
  },
  {
    id: "kraken",
    threadId: "thread-kraken",
    name: "Kraken",
    title: "Web & Research",
    description: "Extracts web pages, docs, and structured facts cleanly.",
    notifications: false,
    color: "cyan",
    mascotBody: "egg",
    unread: false,
    modelSelection: { instanceId: "", model: "" },
    messages: [
      { id: "m-kraken-1", role: "bot", kind: "text", text: "Kraken ready.", at: Date.now() },
    ],
  },
  {
    id: "knull",
    threadId: "thread-knull",
    name: "Knull",
    title: "Systems & Code",
    description: "Builds software, runs verified shell checks, and ships fixes.",
    notifications: false,
    color: "orange",
    mascotBody: "cat",
    unread: false,
    modelSelection: { instanceId: "", model: "" },
    messages: [
      { id: "m-knull-1", role: "bot", kind: "text", text: "Knull ready.", at: Date.now() },
    ],
  },
  {
    id: "xerxes",
    threadId: "thread-xerxes",
    name: "Xerxes",
    title: "Operations & Strategy",
    description: "Runs repeatable workflows, audits results, and tracks routines.",
    notifications: false,
    color: "teal",
    mascotBody: "controller",
    unread: false,
    modelSelection: { instanceId: "", model: "" },
    messages: [
      { id: "m-xerxes-1", role: "bot", kind: "text", text: "Xerxes ready.", at: Date.now() },
    ],
  },
];

const SEED_INSTANCES = [
  {
    instanceId: "openrouter",
    driverKind: "openai-compat",
    displayName: "OpenRouter",
    access: "api",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "API key required — add your OpenRouter key in Settings → Keys.",
    },
  },
  {
    instanceId: "openai",
    driverKind: "openai-compat",
    displayName: "OpenAI",
    access: "api",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "API key required — add your OpenAI key in Settings → Keys.",
    },
  },
  {
    instanceId: "claudeApi",
    driverKind: "claudeAgent",
    displayName: "Anthropic",
    access: "api",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "API key required — add your Anthropic key in Settings → Keys.",
    },
  },
  {
    instanceId: "gemini",
    driverKind: "openai-compat",
    displayName: "Google Gemini",
    access: "api",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "API key required — add your Gemini key in Settings → Keys.",
    },
  },
  {
    instanceId: "xaiApi",
    driverKind: "grok",
    displayName: "xAI (Grok)",
    access: "api",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "API key required — add your xAI key in Settings → Keys.",
    },
  },
  {
    instanceId: "deepseek",
    driverKind: "deepseekAgent",
    displayName: "DeepSeek",
    access: "api",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "API key required — add your DeepSeek key in Settings → Keys.",
    },
  },
  {
    instanceId: "openaiCompat",
    driverKind: "openai-compat",
    displayName: "OpenAI-compatible",
    access: "custom",
    models: {
      default: "",
      options: [],
    },
    snapshot: {
      state: "unavailable",
      authenticated: false,
      models: [],
      reason: "Custom endpoint configuration required in Settings → Keys.",
    },
  },
];

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  assets?: GitHubReleaseAsset[];
}

async function fetchLatestGitHubRelease(): Promise<GitHubReleaseResponse | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch("https://api.github.com/repos/GrabbyGrabby/GrabBots/releases/latest", {
      signal: controller.signal,
      headers: {
        "User-Agent": "GrabBots-Worker/1.0",
        Accept: "application/vnd.github+json",
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as GitHubReleaseResponse;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function toDownloadArtifacts(assets: GitHubReleaseAsset[], matchers: RegExp[]) {
  return assets
    .filter((a) => matchers.some((re) => re.test(a.name)))
    .map((a) => ({
      fileName: a.name,
      relativePath: a.name,
      downloadUrl: a.browser_download_url,
      size: a.size,
    }));
}

const BLOCKED_BOT_UA =
  /CoinCreatorSiteGen|sitewatch|Nx-zDHub|apidomains|Go-http-client|HTTrack|WebCopier|SiteSucker|Scrapy|python-requests|\bwget\b|CCBot|Bytespider|GPTBot|ClaudeBot|meta-externalagent/i;

const BLOCKED_SCANNER_PATH =
  /\/(wp-login\.php|wp-admin|wp-content|xmlrpc\.php|index\.php|phpmyadmin|\.env|\.git|cgi-bin)|(\.(php|sql|bak|tar|gz|zip))$/i;

function withSecurityHeaders(res: Response, pathname: string): Response {
  const headers = new Headers(res.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://cloudflareinsights.com https://api.github.com https://github.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  if (pathname.startsWith("/assets/")) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

const MARKETING_PATHS = new Set([
  "/",
  "/download",
  "/integrations",
  "/whats-new",
  "/contact",
  "/terms",
  "/privacy",
  "/license",
]);

function normalizeMarketingPath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const ua = request.headers.get("user-agent") ?? "";

    if (BLOCKED_BOT_UA.test(ua)) {
      return new Response("Forbidden", {
        status: 403,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex, noarchive",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (
      pathname === "/app" ||
      pathname.startsWith("/app/") ||
      (!pathname.startsWith("/api/grabbots/downloads/file/") &&
        !pathname.startsWith("/assets/") &&
        BLOCKED_SCANNER_PATH.test(pathname))
    ) {
      return new Response("Not Found", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex, noarchive",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (pathname === "/.well-known/grabbots/environment" || pathname === "/.well-known/duskbot/environment") {
      return json({
        version: "0.1.177",
        platform: "cloudflare-workers",
        label: "GrabBots Web",
        capabilities: { emailSignIn: false, cloudHome: false, cloudTeam: false },
      });
    }

    if (pathname === "/api/session" || pathname === "/api/auth/session") {
      return json({ kind: "loopback", trust: "owner", authenticated: true });
    }

    if (pathname === "/api/boot") {
      return json({
        bots: SEED_BOTS,
        groups: [
          {
            id: "grabbots-command-hub",
            threadId: "thread-hub",
            name: "GrabBots Command Hub",
            memberIds: ["zeus", "kraken", "knull", "xerxes"],
            unread: false,
            messages: [],
          },
        ],
        instances: SEED_INSTANCES,
        config: { onboarding: { completedAt: Date.now() } },
        notifications: [],
        routines: [],
        webhooks: [],
      });
    }

    if (pathname === "/api/snapshot") {
      return json({
        bots: SEED_BOTS,
        groups: [
          {
            id: "grabbots-command-hub",
            threadId: "thread-hub",
            name: "GrabBots Command Hub",
            memberIds: ["zeus", "kraken", "knull", "xerxes"],
            unread: false,
            messages: [],
          },
        ],
        instances: SEED_INSTANCES,
        config: { onboarding: { completedAt: Date.now() } },
        notifications: [],
        sections: [],
        pendingQueued: [],
      });
    }

    if (pathname === "/api/events") {
      const encoder = new TextEncoder();
      let timer: ReturnType<typeof setInterval> | undefined;
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode('data: {"kind":"hello","resumed":false,"cursor":"1"}\n\n'));
          timer = setInterval(() => {
            try {
              controller.enqueue(encoder.encode('data: {"kind":"ping"}\n\n'));
            } catch {
              if (timer) clearInterval(timer);
            }
          }, 10000);
        },
        cancel() {
          if (timer) clearInterval(timer);
        },
      });
      return new Response(stream, {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-cache, no-transform",
          connection: "keep-alive",
        },
      });
    }

    if (pathname === "/api/bots") {
      return json({
        bots: SEED_BOTS,
        groups: [
          {
            id: "grabbots-command-hub",
            threadId: "thread-hub",
            name: "GrabBots Command Hub",
            memberIds: ["zeus", "kraken", "knull", "xerxes"],
            unread: false,
            messages: [],
          },
        ],
      });
    }

    if (pathname === "/api/instances") {
      return json({
        instances: SEED_INSTANCES,
      });
    }

    if (pathname === "/api/groups") {
      return json({
        groups: [
          {
            id: "grabbots-command-hub",
            threadId: "thread-hub",
            name: "GrabBots Command Hub",
            memberIds: ["zeus", "kraken", "knull", "xerxes"],
            unread: false,
            messages: [],
          },
        ],
      });
    }

    if (pathname === "/api/themes/active") {
      return json({ theme: null });
    }

    if (pathname === "/api/announcements") {
      return json({ announcements: [] });
    }

    if (pathname === "/api/grabbots/downloads") {
      const release = await fetchLatestGitHubRelease();
      const assets = Array.isArray(release?.assets) ? release.assets : [];
      const version = release?.tag_name ? release.tag_name.replace(/^v/i, "") : "0.1.177";

      const winArtifacts = toDownloadArtifacts(assets, [/GrabBots-setup\.exe$/i, /-setup\.exe$/i, /\.exe$/i, /\.msi$/i]);
      const linuxArtifacts = toDownloadArtifacts(assets, [/GrabBots\.AppImage$/i, /\.AppImage$/i, /GrabBots-amd64\.deb$/i, /\.deb$/i]);
      const macArtifacts = toDownloadArtifacts(assets, [/\.dmg$/i]);
      const androidArtifacts = toDownloadArtifacts(assets, [/GrabBots\.apk$/i, /\.apk$/i]);

      return json({
        product: "GrabBots",
        version,
        checkedAt: Date.now(),
        releaseDirExists: assets.length > 0,
        platforms: {
          windows: {
            id: "windows",
            label: "Windows",
            available: winArtifacts.length > 0,
            cost: "Free",
            costNote: "Open Source",
            buildCommand: "pnpm package:win",
            extensions: [".exe", ".msi"],
            artifacts: winArtifacts,
            notes: winArtifacts.length > 0
              ? "Windows 10 & 11 x64 installer ready from GitHub Releases."
              : "Available via GitHub Releases or local desktop build.",
          },
          linux: {
            id: "linux",
            label: "Linux",
            available: linuxArtifacts.length > 0,
            cost: "Free",
            costNote: "Open Source",
            buildCommand: "pnpm package:linux",
            extensions: [".AppImage", ".deb"],
            artifacts: linuxArtifacts,
            notes: linuxArtifacts.length > 0
              ? "AppImage & .deb packages ready from GitHub Releases."
              : "Available via GitHub Releases or local desktop build.",
          },
          macos: {
            id: "macos",
            label: "macOS",
            available: macArtifacts.length > 0,
            cost: "Free",
            costNote: "Open Source",
            buildCommand: "pnpm package:mac",
            extensions: [".dmg"],
            artifacts: macArtifacts,
            notes: "Available via local desktop build or GitHub Releases",
          },
          android: {
            id: "android",
            label: "Android APK",
            available: androidArtifacts.length > 0,
            cost: "Free",
            costNote: "Open Source",
            buildCommand: "pnpm build:apk",
            extensions: [".apk"],
            artifacts: androidArtifacts,
            notes: androidArtifacts.length > 0
              ? "Android APK ready to sideload from GitHub Releases."
              : "Available via PWA or Android APK build",
          },
          pwa: {
            id: "pwa",
            label: "Web App (PWA)",
            available: true,
            cost: "Free",
            costNote: "Instant Access",
            buildCommand: "pnpm build",
            extensions: [],
            artifacts: [],
            notes: "Runs directly in your browser with offline support",
          },
        },
      });
    }

    if (pathname.startsWith("/api/grabbots/downloads/file/")) {
      const fileName = decodeURIComponent(pathname.slice("/api/grabbots/downloads/file/".length));
      if (!fileName || fileName.includes("/") || fileName.includes("..")) {
        return json({ error: "Invalid file name" }, 400);
      }
      return Response.redirect(
        `https://github.com/GrabbyGrabby/GrabBots/releases/latest/download/${encodeURIComponent(fileName)}`,
        302,
      );
    }

    if (pathname === "/api/connectors/catalog") {
      return json({
        ok: true,
        configured: true,
        source: "curated",
        mode: "managed",
        setup: "ready",
        cards: [],
        pagination: null,
      });
    }

    if (
      pathname === "/api/connectors/connected" ||
      pathname === "/api/connectors/inventory" ||
      pathname === "/api/webhooks"
    ) {
      return json({
        ok: true,
        configured: true,
        apps: [],
        connections: [],
        items: [],
        connected: [],
        webhooks: [],
        services: {},
        authoritative: true,
      });
    }

    if (pathname.startsWith("/api/bots/") && pathname.endsWith("/messages")) {
      return json({ ok: true });
    }

    if (pathname.startsWith("/api/groups/") && pathname.endsWith("/messages")) {
      return json({ ok: true });
    }

    if (pathname === "/api/brand") {
      return json({ name: "GrabBots", shortName: "GrabBots" });
    }

    if (pathname === "/api/config" || pathname === "/api/routines" || pathname === "/api/inbox") {
      return json({ ok: true, items: [], routines: [], runs: [] });
    }

    if (pathname.startsWith("/api/")) {
      return json({ ok: true });
    }

    if (request.method === "GET" && MARKETING_PATHS.has(normalizeMarketingPath(pathname))) {
      return withSecurityHeaders(
        await env.ASSETS.fetch(new Request(new URL("/marketing", request.url), request)),
        "/marketing",
      );
    }

    return withSecurityHeaders(await env.ASSETS.fetch(request), pathname);
  },
};
