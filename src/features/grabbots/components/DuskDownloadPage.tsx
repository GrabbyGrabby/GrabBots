import { useEffect, useRef, useState } from "react";
import {
  Bot,
  CalendarClock,
  Cpu,
  Download,
  FileText,
  Laptop,
  Monitor,
  ShieldCheck,
  Smartphone,
  Terminal,
} from "lucide-react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

import { EyeTracker } from "@/components/EyeTracker";
import { InteractiveBotAvatar } from "@/components/InteractiveBotAvatar";
import FuzzyCritterFooter from "@/components/ui/fuzzy-critter-footer";
import { ProductShowcaseScreens } from "./ProductShowcaseScreens";
import { ScrollBotSquadSection, SQUAD_BOTS } from "./ScrollBotSquad";

const GH_RELEASES_DL = "https://github.com/GrabbyGrabby/GrabBots/releases/latest/download";
const GH_RELEASES_PAGE = "https://github.com/GrabbyGrabby/GrabBots/releases";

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

interface FeatureCard {
  title: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
}

const CAPABILITY_CARDS: FeatureCard[] = [
  {
    title: "Bring Your Own AI Plans",
    badge: "0% Token Markup",
    description:
      "Connect Claude, ChatGPT, Grok, Gemini, OpenRouter, or local Ollama & LM Studio models you already pay for — no metered cloud fees.",
    icon: <Cpu size={19} aria-hidden="true" />,
  },
  {
    title: "Own PC & Sandboxed Browser",
    badge: "CUA Control",
    description:
      "Every bot gets its own workspace, shell, and live browser with screen streaming, file diffs, and human-in-the-loop approvals.",
    icon: <Terminal size={19} aria-hidden="true" />,
  },
  {
    title: "Persistent Editable Memory",
    badge: "SOUL.md & Context",
    description:
      "Bots remember preferences, codebases, and past decisions in plain readable markdown files stored directly on your machine.",
    icon: <FileText size={19} aria-hidden="true" />,
  },
  {
    title: "Autonomous Schedules & Cron",
    badge: "24/7 Routines",
    description:
      "Schedule morning digests, PR monitors, release checks, and recurring tasks that wake your bots automatically.",
    icon: <CalendarClock size={19} aria-hidden="true" />,
  },
  {
    title: "Multi-Bot Squad Rooms",
    badge: "Team Handoffs",
    description:
      "Put your engineer, browser agent, and researcher bots in one room to plan, execute, and verify work together.",
    icon: <Bot size={19} aria-hidden="true" />,
  },
  {
    title: "Native Apps & Mobile APK",
    badge: "Windows · Linux · APK",
    description:
      "Runs natively on Windows, Linux, and Android APK with instant QR pairing over LAN or encrypted relay — never exposed as an open web app.",
    icon: <ShieldCheck size={19} aria-hidden="true" />,
  },
];

function localDownloadHref(
  platform: Platform | undefined,
  findArtifact: (p: Platform) => Artifact | undefined,
  apiPath: (a: Artifact) => string,
): string | null {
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
    <article className="group flex flex-col gap-5 rounded-[28px] border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99]">
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-raised)] text-[var(--color-ink)]">
          {card.icon}
        </span>
        <span className="rounded-full bg-[var(--color-raised)] px-3 py-1 text-[11px] font-normal tracking-wide text-[var(--color-ink-secondary)]">
          {sizeLabel ? `${sizeLabel} · Free` : "Free · Open Source"}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="text-[18px] font-normal tracking-tight text-[var(--color-ink)]">{card.label}</h3>
        <p className="text-[13px] font-light text-[var(--color-ink-secondary)]">{card.subtitle}</p>
      </div>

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

export function DuskDownloadPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [navHidden, setNavHidden] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTop = useRef(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/grabbots/downloads")
      .then((r) => (r.ok ? (r.json() as Promise<Payload>) : null))
      .then((p) => {
        if (alive && p) setData(p);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const onScroll = () => {
      const top = container.scrollTop;
      const shouldHide = top > lastScrollTop.current && top > 110;
      lastScrollTop.current = top;
      setNavHidden((prev) => (prev === shouldHide ? prev : shouldHide));
    };
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, []);

  const version = data?.version ?? "0.1.177";
  const winArtifact =
    data?.platforms?.windows?.artifacts?.find((a) => a.fileName.endsWith(".exe")) ??
    data?.platforms?.windows?.artifacts?.[0];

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
      subtitle: "Phone & tablet · QR-paired .apk",
      icon: <Smartphone size={22} aria-hidden="true" />,
      platform: data?.platforms?.android,
      findArtifact: (p) => p.artifacts?.[0],
      apiPath: (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
      ghFallback: `${GH_RELEASES_DL}/GrabBots.apk`,
    },
  ];

  return (
    <div
      ref={scrollContainerRef}
      style={{
        ["--color-app" as string]: "#F0E7D5",
        ["--color-background" as string]: "#F0E7D5",
        ["--color-card" as string]: "#FAF6EC",
        ["--color-panel" as string]: "#F6EFE0",
        ["--color-raised" as string]: "#E8DEC8",
        ["--color-ink" as string]: "#141413",
        ["--color-foreground" as string]: "#141413",
        ["--color-ink-secondary" as string]: "#4A463F",
        ["--color-muted-foreground" as string]: "#4A463F",
        ["--color-ink-tertiary" as string]: "#756F64",
        ["--color-hairline" as string]: "rgba(20, 20, 19, 0.35)",
        ["--color-border" as string]: "rgba(20, 20, 19, 0.16)",
      }}
      className="relative h-full w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-[#F0E7D5] text-[#141413]"
    >
      {/* ── Smart-scroll floating pill navbar ─────────────────────────────── */}
      <div
        className={`sticky top-0 z-30 flex justify-center px-3 pt-3 pb-2 pointer-events-none transition-all duration-300 sm:px-4 sm:pt-4 ${
          navHidden ? "-translate-y-20 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <header className="pointer-events-auto flex max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-panel)]/90 px-2.5 py-1.5 shadow-lg backdrop-blur-md sm:gap-3 sm:px-4 sm:py-2">
          <a
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-full px-2 py-1 text-[13px] font-normal text-[var(--color-ink)] no-underline transition-colors hover:bg-[var(--color-raised)]"
          >
            <EyeTracker size={22} shape="Cube" eyes="Slant" idle />
            <span className="hidden sm:inline">GrabBots</span>
          </a>

          <nav className="flex items-center gap-0.5 text-[12px] sm:gap-1 sm:text-[13px]" aria-label="Primary">
            <a
              href="#features"
              className="rounded-full px-2.5 py-1.5 font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] hover:text-[var(--color-ink)] sm:px-3"
            >
              Features
            </a>
            <a
              href="#screens"
              className="rounded-full px-2.5 py-1.5 font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] hover:text-[var(--color-ink)] sm:px-3"
            >
              Screens
            </a>
            <a
              href="#squad"
              className="hidden rounded-full px-3 py-1.5 font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] hover:text-[var(--color-ink)] md:block"
            >
              Squad
            </a>
            <a
              href="#downloads"
              className="rounded-full px-2.5 py-1.5 font-normal text-[var(--color-ink)] no-underline transition-colors hover:bg-[var(--color-raised)] sm:px-3"
            >
              Downloads
            </a>
            <a
              href={GH_RELEASES_PAGE}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-full px-3 py-1.5 font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] hover:text-[var(--color-ink)] sm:block"
            >
              GitHub
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 border-l border-[var(--color-hairline)]/40 pl-2">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="cursor-pointer rounded-full px-2.5 py-1.5 text-[12px] font-normal text-[var(--color-ink)] transition-colors hover:bg-[var(--color-raised)] sm:px-3 sm:text-[13px]"
                >
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  type="button"
                  className="cursor-pointer rounded-full bg-[var(--color-ink)] px-2.5 py-1.5 text-[12px] font-normal text-[var(--color-app)] transition-opacity hover:opacity-90 sm:px-3 sm:text-[13px]"
                >
                  Get started
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <a
                href="#downloads"
                className="rounded-full bg-[var(--color-ink)] px-3 py-1.5 text-[12px] font-normal text-[var(--color-app)] no-underline transition-opacity hover:opacity-90 sm:text-[13px]"
              >
                Get Apps
              </a>
              <UserButton />
            </Show>
          </div>
        </header>
      </div>

      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
        {/* ── Hero section ─────────────────────────────────────────────────── */}
        <section className="relative flex flex-col items-center rounded-[36px] border border-[var(--color-hairline)]/40 bg-[var(--color-card)] px-5 py-12 text-center shadow-sm sm:px-10 sm:py-16">
          <h1
            className="text-[clamp(48px,9vw,92px)] font-medium leading-[0.98] tracking-[-0.04em] text-[var(--color-ink)]"
            style={{ fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
          >
            GrabBots
          </h1>

          <p className="mt-4 max-w-3xl text-[clamp(24px,4.2vw,42px)] font-light leading-[1.15] tracking-[-0.03em] text-[var(--color-ink)]">
            The free Grok Bot alternative{" "}
            <span className="text-[var(--color-ink-secondary)]">— on your own AI.</span>
          </p>

          <p className="mx-auto mt-5 max-w-2xl text-[clamp(15px,2vw,18px)] font-light leading-[1.6] text-[var(--color-ink-secondary)]">
            Run a squad of AI contacts on your own Windows or Linux machine and pair your Android APK in one QR scan.
            Bring Claude, ChatGPT, Grok, Gemini, or local Ollama models with isolated workspaces, live browsers,
            persistent memory, and zero cloud token markups.
          </p>

          {/* Twin Pill CTAs — native apps only */}
          <div className="mt-8 flex w-full flex-wrap items-center justify-center gap-3">
            <a
              href={
                localDownloadHref(
                  data?.platforms?.windows,
                  (p) => winArtifact ?? p.artifacts?.[0],
                  (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
                ) ?? `${GH_RELEASES_DL}/GrabBots-setup.exe`
              }
              download="GrabBots-setup.exe"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-7 text-[14px] font-normal text-[var(--color-app)] no-underline transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <Monitor size={15} aria-hidden="true" />
              Download for Windows
            </a>
            <a
              href="#downloads"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[var(--color-hairline)]/60 bg-[var(--color-panel)] px-6 text-[14px] font-normal text-[var(--color-ink)] no-underline transition-colors hover:bg-[var(--color-raised)] active:scale-[0.98]"
            >
              <Smartphone size={15} aria-hidden="true" />
              Android APK &amp; Linux
            </a>
            <a
              href="#screens"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full px-5 text-[14px] font-normal text-[var(--color-ink-secondary)] no-underline transition-colors hover:bg-[var(--color-raised)] hover:text-[var(--color-ink)]"
            >
              Explore screens
            </a>
          </div>

          {/* Interactive bot avatar squad dock */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3 rounded-full border border-[var(--color-hairline)]/35 bg-[var(--color-panel)]/85 px-5 py-2.5 shadow-xs">
            {SQUAD_BOTS.map((bot) => (
              <a
                key={bot.id}
                href="#squad"
                title={`${bot.name} — ${bot.role}`}
                className="flex items-center gap-1.5 rounded-full px-1.5 py-0.5 text-[12px] font-normal text-[var(--color-ink-secondary)] no-underline transition-transform hover:scale-110 hover:text-[var(--color-ink)]"
              >
                <InteractiveBotAvatar
                  type={bot.type}
                  name={bot.name}
                  color={bot.color}
                  size={28}
                  state={bot.state}
                  trackPointer
                />
                <span className="hidden sm:inline">{bot.name}</span>
              </a>
            ))}
          </div>

          <p className="mt-5 text-[12px] font-light text-[var(--color-ink-tertiary)]">
            Native apps only (Windows · Linux · Android APK) · v{version} · Apache 2.0
          </p>
        </section>

        {/* ── What GrabBots Can Actually Do ────────────────────────────────── */}
        <section id="features" className="mt-16 scroll-mt-24 sm:mt-20" aria-labelledby="features-heading">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-raised)]/60 px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[var(--color-ink-secondary)]">
                What GrabBots Does
              </span>
              <h2
                id="features-heading"
                className="mt-3 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[var(--color-ink)]"
              >
                Real agents with real tools — under your roof.
              </h2>
            </div>
            <p className="max-w-sm text-[13px] font-light text-[var(--color-ink-secondary)]">
              Not a wrapper around one chat tab. Each bot is an autonomous teammate with its own tools and memory.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITY_CARDS.map((card) => (
              <article
                key={card.title}
                className="flex flex-col gap-4 rounded-[28px] border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-raised)] text-[var(--color-ink)]">
                    {card.icon}
                  </span>
                  <span className="rounded-full bg-[var(--color-raised)] px-3 py-1 text-[11px] font-normal text-[var(--color-ink-secondary)]">
                    {card.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-[17px] font-normal tracking-tight text-[var(--color-ink)]">{card.title}</h3>
                  <p className="mt-1.5 text-[13px] font-light leading-relaxed text-[var(--color-ink-secondary)]">
                    {card.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── Interactive Product Screens ───────────────────────────────────── */}
        <ProductShowcaseScreens />

        {/* ── Scroll-Reactive Bot Squad ────────────────────────────────────── */}
        <ScrollBotSquadSection scrollContainerRef={scrollContainerRef} />

        {/* ── Platform Downloads ───────────────────────────────────────────── */}
        <section id="downloads" className="mt-16 scroll-mt-24 sm:mt-20" aria-labelledby="downloads-heading">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <span className="inline-flex items-center rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-raised)]/60 px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[var(--color-ink-secondary)]">
                Native Clients Only
              </span>
              <h2
                id="downloads-heading"
                className="mt-3 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[var(--color-ink)]"
              >
                Download GrabBots
              </h2>
            </div>
            <span className="text-[13px] text-[var(--color-ink-tertiary)]">v{version}</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <PackageCard key={card.id} card={card} />
            ))}
          </div>

          <p className="mt-6 text-center text-[12px] font-light text-[var(--color-ink-tertiary)]">
            All packages are published on{" "}
            <a
              href={GH_RELEASES_PAGE}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--color-ink)]"
            >
              GitHub Releases
            </a>
            . Automated, reproducible builds for Windows, Linux, and Android APK.
          </p>
        </section>
      </main>

      {/* ── Fixed FuzzyCritterFooter ───────────────────────────────────────── */}
      <FuzzyCritterFooter
        wordmark="GrabBots"
        name="GrabBots"
        tagline="The free Grok Bot alternative — your AI squad on Windows, Linux, and Android APK."
        copyright="© 2026 GrabBots Contributors"
        legal={[
          { label: "Apache 2.0", href: "https://github.com/GrabbyGrabby/GrabBots/blob/main/LICENSE" },
          { label: "Security", href: "https://github.com/GrabbyGrabby/GrabBots/blob/main/SECURITY.md" },
        ]}
        columns={[
          {
            title: "Product",
            links: [
              { label: "Features", href: "#features" },
              { label: "Product Screens", href: "#screens" },
              { label: "AI Squad", href: "#squad" },
            ],
          },
          {
            title: "Platforms",
            links: [
              { label: "Windows (.exe)", href: "#downloads" },
              { label: "Linux (.AppImage / .deb)", href: "#downloads" },
              { label: "Android APK", href: "#downloads" },
            ],
          },
          {
            title: "Open Source",
            links: [
              { label: "GitHub", href: "https://github.com/GrabbyGrabby/GrabBots" },
              { label: "Releases", href: GH_RELEASES_PAGE },
              { label: "Contributing", href: "https://github.com/GrabbyGrabby/GrabBots/blob/main/CONTRIBUTING.md" },
            ],
          },
        ]}
      />
    </div>
  );
}
