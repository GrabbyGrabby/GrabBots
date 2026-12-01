import { useCallback, useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Laptop, Monitor, RefreshCw, Smartphone } from "lucide-react";

import { cn } from "@/lib/cn";
import { serverFetch } from "@/lib/relay-server";
import type { GrabBotsDownloadsPayload, PlatformDownloadInfo } from "../types";

// GitHub releases base URL — set this to your actual release page
const GITHUB_RELEASES = "https://github.com/GrabbyGrabby/GrabBots/releases/latest";

interface PlatformCard {
  platform: PlatformDownloadInfo;
  icon: React.ReactNode;
  subtitle: string;
  downloadHref: string;
}

function PlatformDownloadCard({ platform, icon, subtitle, downloadHref }: PlatformCard) {
  return (
    <div
      data-download-card={platform.id}
      className="flex flex-col justify-between gap-5 rounded-4xl border border-hairline/45 bg-card p-6 transition-shadow hover:shadow-md"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-hairline/40 bg-raised text-ink">
            {icon}
          </span>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
              "bg-raised text-ink-secondary",
            )}
          >
            {platform.cost || "Free"}
          </span>
        </div>

        <div>
          <h3 className="text-[16px] font-semibold text-ink">{platform.label}</h3>
          <p className="mt-0.5 text-[12px] text-ink-secondary">{subtitle}</p>
        </div>

        <p className="text-[13px] leading-relaxed text-ink-secondary">{platform.notes}</p>
      </div>

      <a
        href={platform.artifacts.length > 0
          ? `/${platform.artifacts[0]?.relativePath ?? ""}`
          : downloadHref}
        target="_blank"
        rel="noopener noreferrer"
        className="ui-button ui-button-primary ui-button-pill w-full justify-center gap-2 py-2.5 text-[13px]"
      >
        <Download size={14} aria-hidden="true" />
        {platform.artifacts.length > 0
          ? `Download ${platform.artifacts[0]?.fileName ?? platform.label}`
          : `Download ${platform.label}`}
        {platform.artifacts.length === 0 && (
          <ExternalLink size={12} aria-hidden="true" className="ml-auto opacity-60" />
        )}
      </a>
    </div>
  );
}

const DEFAULT_PAYLOAD: GrabBotsDownloadsPayload = {
  product: "GrabBots",
  version: "0.1.177",
  checkedAt: 0,
  releaseDirExists: false,
  platforms: {
    windows: {
      id: "windows",
      label: "Windows",
      cost: "Free",
      costNote: "",
      extensions: [".exe", ".msi"],
      available: false,
      artifacts: [],
      buildCommand: "pnpm dist:win",
      notes: "Native Windows 10 & 11 desktop app. Download the .exe installer from GitHub Releases.",
    },
    linux: {
      id: "linux",
      label: "Linux",
      cost: "Free",
      costNote: "",
      extensions: [".AppImage", ".deb"],
      available: false,
      artifacts: [],
      buildCommand: "pnpm dist:linux",
      notes: "AppImage and .deb packages for all major Linux distributions.",
    },
    android: {
      id: "android",
      label: "Android APK",
      cost: "Free",
      costNote: "",
      extensions: [".apk"],
      available: false,
      artifacts: [],
      buildCommand: "pnpm android:apk",
      notes: "Native Android APK. Enable 'Install from unknown sources' and sideload.",
    },
    macos: {
      id: "macos",
      label: "macOS",
      cost: "Free",
      costNote: "",
      extensions: [".dmg"],
      available: false,
      artifacts: [],
      buildCommand: "pnpm dist:mac",
      notes: "macOS .dmg installer (coming soon).",
    },
    pwa: {
      id: "pwa",
      label: "Web PWA",
      cost: "Free",
      costNote: "",
      extensions: [],
      available: true,
      artifacts: [],
      buildCommand: "pnpm build",
      notes: "Install as a PWA from your browser.",
    },
  },
};

export function DownloadsHub() {
  const [data, setData] = useState<GrabBotsDownloadsPayload>(DEFAULT_PAYLOAD);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const loadDownloads = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    try {
      const response = await serverFetch("/api/grabbots/downloads", { signal: controller.signal });
      if (response.ok) {
        const payload = (await response.json()) as GrabBotsDownloadsPayload;
        if (!controller.signal.aborted) setData(payload);
      }
    } catch {
      // Silently fall back to default; we always show the cards
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDownloads();
    return () => abortRef.current?.abort();
  }, [loadDownloads]);

  const cards: PlatformCard[] = [
    {
      platform: data.platforms.windows,
      icon: <Monitor size={20} aria-hidden="true" />,
      subtitle: ".exe / .msi installer",
      downloadHref: GITHUB_RELEASES,
    },
    {
      platform: data.platforms.linux,
      icon: <Laptop size={20} aria-hidden="true" />,
      subtitle: "AppImage / .deb",
      downloadHref: GITHUB_RELEASES,
    },
    {
      platform: data.platforms.android,
      icon: <Smartphone size={20} aria-hidden="true" />,
      subtitle: "Android APK sideload",
      downloadHref: GITHUB_RELEASES,
    },
  ];

  return (
    <section id="grabbots-downloads-hub" aria-labelledby="grabbots-downloads-heading" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="grabbots-downloads-heading" className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
            Download GrabBots
          </h2>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Available for Windows, Linux, and Android — always free and open source.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDownloads()}
          disabled={loading}
          className="ui-button ui-button-pill gap-1.5"
        >
          <RefreshCw size={13} aria-hidden="true" className={cn(loading && "animate-spin")} />
          <span>{loading ? "Checking…" : "Check for updates"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <PlatformDownloadCard key={card.platform.id} {...card} />
        ))}
      </div>

      <p className="text-center text-[12px] text-ink-tertiary">
        All packages are available on{" "}
        <a
          href={GITHUB_RELEASES}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-ink"
        >
          GitHub Releases
        </a>
        . v{data.version}.
      </p>
    </section>
  );
}
