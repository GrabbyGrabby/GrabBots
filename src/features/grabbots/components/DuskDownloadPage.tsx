import { useEffect, useState } from "react";
import { Download, Laptop, Monitor, Smartphone } from "lucide-react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

import { EyeTracker } from "@/components/EyeTracker";
import FuzzyCritterFooter from "@/components/ui/fuzzy-critter-footer";

// ── GitHub Releases ──────────────────────────────────────────────────────────
const GH_RELEASES_DL = "https://github.com/GrabbyGrabby/GrabBots/releases/latest/download";
const GH_RELEASES_PAGE = "https://github.com/GrabbyGrabby/GrabBots/releases";

// ── Types ────────────────────────────────────────────────────────────────────
interface Artifact {
  fileName: string;
  relativePath: string;
  downloadUrl?: string;
  size?: number;
}
interface Platform {
  available: boolean;
  artifacts?: Artifact[];
}
interface Payload {
  version: string;
  platforms?: {
    windows?: Platform;
    linux?: Platform;
    android?: Platform;
  };
}

// ── Download card data ───────────────────────────────────────────────────────
interface PkgCard {
  id: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  platform: Platform | undefined;
  findArtifact: (p: Platform) => Artifact | undefined;
  apiPath: (a: Artifact) => string;
  ghFallback: string;
}

function localDownloadHref(platform: Platform | undefined, findArtifact: (p: Platform) => Artifact | undefined, apiPath: (a: Artifact) => string): string | null {
  if (!platform?.available) return null;
  const a = findArtifact(platform);
  if (!a) return null;
  return a.downloadUrl ?? apiPath(a);
}

function formatFileSize(bytes?: number): string | null {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
}

// ── Package card UI ──────────────────────────────────────────────────────────
function PackageCard({ card }: { card: PkgCard }) {
  const artifact = card.platform?.available ? card.findArtifact(card.platform) : undefined;
  const href = localDownloadHref(card.platform, card.findArtifact, card.apiPath) ?? card.ghFallback;
  const sizeLabel = formatFileSize(artifact?.size);
  const defaultFileName =
    card.id === "windows" ? "GrabBots-setup.exe" : card.id === "linux" ? "GrabBots.AppImage" : "GrabBots.apk";
  const fileName = artifact?.fileName ?? defaultFileName;
  const secondaryDeb = card.id === "linux"
    ? card.platform?.artifacts?.find((a) => a.fileName.endsWith(".deb") && a.fileName !== artifact?.fileName)
    : undefined;

  return (
    <article className="group flex flex-col gap-5 rounded-[28px] border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.99]">
      {/* Icon + badge */}
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-raised)] text-[var(--color-ink)]">
          {card.icon}
        </span>
        <span className="rounded-full bg-[var(--color-raised)] px-3 py-1 text-[11px] font-normal tracking-wide text-[var(--color-ink-secondary)]">
          {sizeLabel ? `${sizeLabel} · Free` : "Free · Open Source"}
        </span>
      </div>

      {/* Title + subtitle */}
      <div className="flex flex-col gap-1">
        <h3 className="text-[18px] font-normal tracking-tight text-[var(--color-ink)]">{card.label}</h3>
        <p className="text-[13px] font-light text-[var(--color-ink-secondary)]">{card.subtitle}</p>
      </div>

      {/* CTA */}
      <div className="mt-auto flex flex-col gap-2">
        <a
          href={href}
          download={fileName}
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-6 py-3 text-[13px] font-normal text-[var(--color-app)] no-underline transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          <Download size={14} aria-hidden="true" />
          {`Download ${card.label}`}
        </a>
        {card.id === "linux" && (
          <a
            href={secondaryDeb ? (secondaryDeb.downloadUrl ?? card.apiPath(secondaryDeb)) : `${GH_RELEASES_DL}/GrabBots-amd64.deb`}
            download={secondaryDeb?.fileName ?? "GrabBots-amd64.deb"}
            className="text-center text-[12px] text-[var(--color-ink-secondary)] underline underline-offset-2 hover:text-[var(--color-ink)]"
          >
            Download .deb package
          </a>
        )}
      </div>
    </article>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export function DuskDownloadPage() {
  const [data, setData] = useState<Payload | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/grabbots/downloads")
      .then((r) => (r.ok ? (r.json() as Promise<Payload>) : null))
      .then((p) => { if (alive && p) setData(p); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const version = data?.version ?? "0.1.177";
  const winArtifact = data?.platforms?.windows?.artifacts?.find((a) => a.fileName.endsWith(".exe")) ?? data?.platforms?.windows?.artifacts?.[0];

  const cards: PkgCard[] = [
    {
      id: "windows",
      label: "Windows",
      subtitle: "Windows 10 & 11 · x64 installer (.exe)",
      icon: <Monitor size={22} aria-hidden="true" />,
      platform: data?.platforms?.windows,
      findArtifact: (p) => p.artifacts?.find((a) => a.fileName.endsWith(".exe")) ?? p.artifacts?.[0],
      apiPath: (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
      ghFallback: `${GH_RELEASES_DL}/GrabBots-setup.exe`,
    },
    {
      id: "linux",
      label: "Linux",
      subtitle: "All distributions · .AppImage & .deb",
      icon: <Laptop size={22} aria-hidden="true" />,
      platform: data?.platforms?.linux,
      findArtifact: (p) => p.artifacts?.find((a) => a.fileName.endsWith(".AppImage")) ?? p.artifacts?.[0],
      apiPath: (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
      ghFallback: `${GH_RELEASES_DL}/GrabBots.AppImage`,
    },
    {
      id: "android",
      label: "Android APK",
      subtitle: "Phone & tablet · sideload .apk",
      icon: <Smartphone size={22} aria-hidden="true" />,
      platform: data?.platforms?.android,
      findArtifact: (p) => p.artifacts?.[0],
      apiPath: (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
      ghFallback: `${GH_RELEASES_DL}/GrabBots.apk`,
    },
  ];

  return (
    <div className="h-full w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-[var(--color-app)] text-[var(--color-ink)]">

      {/* ── Floating pill navbar ───────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 flex justify-center px-3 pt-3 pb-2 pointer-events-none sm:px-4 sm:pt-4">
        <header className="pointer-events-auto flex max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-panel)]/90 px-2.5 py-1.5 shadow-lg backdrop-blur-md sm:gap-4 sm:px-5 sm:py-2">
          <a
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-full px-2 py-1 text-[13px] font-normal text-[var(--color-ink)] no-underline transition-colors hover:bg-[var(--color-raised)]"
          >
            <EyeTracker size={22} shape="Cube" eyes="Slant" idle />
            <span className="hidden sm:inline">GrabBots</span>
          </a>

          <nav className="flex items-center gap-0.5 text-[12px] sm:gap-1 sm:text-[13px]">
            <a href="#downloads" className="rounded-full px-2.5 py-1.5 font-normal text-[var(--color-ink)] no-underline transition-colors hover:bg-[var(--color-raised)] sm:px-3">
              Downloads
            </a>
            <a href={GH_RELEASES_PAGE} target="_blank" rel="noopener noreferrer" className="hidden rounded-full px-3 py-1.5 font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] sm:block">
              GitHub
            </a>
            <a href="/pair" className="hidden rounded-full px-3 py-1.5 font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] sm:block">
              Pair device
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 border-l border-[var(--color-hairline)]/40 pl-2">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button type="button" className="cursor-pointer rounded-full px-2.5 py-1.5 text-[12px] font-normal text-[var(--color-ink)] transition-colors hover:bg-[var(--color-raised)] sm:px-3 sm:text-[13px]">
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button type="button" className="cursor-pointer rounded-full bg-[var(--color-ink)] px-2.5 py-1.5 text-[12px] font-normal text-[var(--color-app)] transition-opacity hover:opacity-90 sm:px-3 sm:text-[13px]">
                  Get started
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <a
                href="/app"
                className="rounded-full bg-[var(--color-ink)] px-3 py-1.5 text-[12px] font-normal text-[var(--color-app)] no-underline transition-opacity hover:opacity-90 sm:text-[13px]"
              >
                Open App
              </a>
              <UserButton />
            </Show>
          </div>
        </header>
      </div>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <main className="mx-auto w-full max-w-5xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
        <section className="flex flex-col items-center text-center">
          {/* Eyebrow badge */}
          <span className="inline-flex items-center rounded-full border border-[var(--color-hairline)]/50 bg-[var(--color-raised)]/60 px-3.5 py-1.5 text-[10px] font-normal uppercase tracking-[0.18em] text-[var(--color-ink-secondary)] sm:px-4 sm:text-[11px]">
            Windows · Linux · Android APK · Free
          </span>

          {/* Headline */}
          <h1 className="mt-5 text-[clamp(44px,9vw,84px)] font-light leading-[0.96] tracking-[-0.04em] text-[var(--color-ink)]">
            GrabBots
          </h1>

          {/* Tagline */}
          <p className="mx-auto mt-4 max-w-xl text-[clamp(15px,2vw,19px)] font-light leading-[1.5] text-[var(--color-ink-secondary)]">
            Your AI squad with its own PC, memory, and live chat pages.
            Download the native app — always free and open source.
          </p>

          {/* Primary CTAs */}
          <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3">
            <a
              href={localDownloadHref(data?.platforms?.windows, (p) => winArtifact ?? p.artifacts?.[0], (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`) ?? `${GH_RELEASES_DL}/GrabBots-setup.exe`}
              download="GrabBots-setup.exe"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-6 text-[14px] font-normal text-[var(--color-app)] no-underline transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <Monitor size={15} aria-hidden="true" />
              Download for Windows
            </a>
            <a
              href="/app"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[var(--color-hairline)]/60 bg-[var(--color-card)] px-6 text-[14px] font-normal text-[var(--color-ink)] no-underline transition-colors hover:bg-[var(--color-raised)] active:scale-[0.98]"
            >
              Open Web App
            </a>
          </div>

          <p className="mt-4 text-[12px] font-light text-[var(--color-ink-tertiary)]">
            Windows 10 &amp; 11 · Linux AppImage / .deb · Android APK · v{version}
          </p>
        </section>

        {/* ── Platform cards ──────────────────────────────────────────────── */}
        <section id="downloads" className="mt-12 scroll-mt-24 sm:mt-14">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[clamp(24px,3.5vw,38px)] font-light tracking-[-0.03em] text-[var(--color-ink)]">
              All downloads
            </h2>
            <span className="text-[13px] text-[var(--color-ink-tertiary)]">v{version}</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <PackageCard key={card.id} card={card} />
            ))}
          </div>

          <p className="mt-6 text-center text-[12px] font-light text-[var(--color-ink-tertiary)]">
            All packages are on{" "}
            <a href={GH_RELEASES_PAGE} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[var(--color-ink)]">
              GitHub Releases
            </a>
            . Builds are automated and reproducible.
          </p>
        </section>
      </main>

      {/* ── FuzzyCritterFooter ──────────────────────────────────────────────── */}
      <FuzzyCritterFooter
        wordmark="GrabBots"
        name="GrabBots"
        tagline="Your AI squad with its own PC, memory, and live chat pages."
        copyright="© 2026 GrabBots Contributors"
        columns={[
          {
            title: "Product",
            links: [
              { label: "Overview", href: "/" },
              { label: "Downloads", href: "#downloads" },
              { label: "Pair device", href: "/pair" },
            ],
          },
          {
            title: "Open Source",
            links: [
              { label: "GitHub", href: "https://github.com/GrabbyGrabby/GrabBots" },
              { label: "Releases", href: GH_RELEASES_PAGE },
              { label: "Apache 2.0", href: "https://github.com/GrabbyGrabby/GrabBots/blob/main/LICENSE" },
            ],
          },
          {
            title: "Support",
            links: [
              { label: "Docs", href: "#" },
              { label: "Community", href: "#" },
            ],
          },
        ]}
      />
    </div>
  );
}
