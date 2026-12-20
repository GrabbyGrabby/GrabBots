import { useEffect, useRef, useState } from "react";
import { WebDirectoryFooter } from "./WebDirectoryFooter";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  FileText,
  Globe,
  KeyRound,
  Laptop,
  Lock,
  Monitor,
  Pencil,
  Plug,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
  Users,
  Zap,
} from "lucide-react";

import { EyeTracker } from "@/components/EyeTracker";
import LazyFuzzyCritterFooter from "@/components/ui/LazyFuzzyCritterFooter";
import {
  CalendarBrandIcon,
  FigmaBrandIcon,
  GitHubBrandIcon,
  GmailBrandIcon,
  LinearBrandIcon,
  NotionBrandIcon,
  ProviderBrandIcon,
  ProviderInlineChip,
  SlackBrandIcon,
  StripeBrandIcon,
} from "./BrandMarks";
import { ProductShowcaseScreens } from "./ProductShowcaseScreens";

const GH_REPO = "https://github.com/GrabbyGrabby/GrabBots";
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
  eyecatcher: string;
  subline: string;
  screenBg: string;
  screenDark?: boolean;
  topVisual: React.ReactNode;
  leftAction: { icon: React.ReactNode; label: string };
  rightAction: { icon: React.ReactNode; label: string };
}

const CAPABILITY_CARDS: FeatureCard[] = [
  {
    title: "Bring Your Own AI",
    eyecatcher: "0% Markup",
    subline: "Use your own API keys or OAuth with Claude, GPT, Grok, or Ollama — zero middleman fees.",
    screenBg: "bg-[#FFF1C9]",
    topVisual: (
      <div className="flex items-center justify-center -space-x-2">
        {(["claude", "chatgpt", "grok", "gemini"] as const).map((id) => (
          <span
            key={id}
            className="flex size-10 items-center justify-center rounded-full bg-white shadow-xs"
          >
            <ProviderBrandIcon id={id} size={18} />
          </span>
        ))}
      </div>
    ),
    leftAction: { icon: <KeyRound size={15} aria-hidden="true" />, label: "Your Key" },
    rightAction: { icon: <ShieldCheck size={15} aria-hidden="true" />, label: "OAuth" },
  },
  {
    title: "Own PC & Browser",
    eyecatcher: "Live VM",
    subline: "Each bot runs in its own sandboxed shell & browser with live watchable diffs and approval gates.",
    screenBg: "bg-[#C8F5DF]",
    topVisual: (
      <div className="flex items-center justify-center -space-x-2">
        <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#0A0A0C] shadow-xs">
          <Terminal size={17} aria-hidden="true" />
        </span>
        <span className="flex size-10 items-center justify-center rounded-full bg-[#0A0A0C] text-white shadow-xs">
          <Globe size={17} aria-hidden="true" />
        </span>
      </div>
    ),
    leftAction: { icon: <Eye size={15} aria-hidden="true" />, label: "Watch Live" },
    rightAction: { icon: <CheckCircle2 size={15} aria-hidden="true" />, label: "Approve" },
  },
  {
    title: "Editable Memory",
    eyecatcher: "SOUL.md",
    subline: "Plain Markdown memory & personality files saved locally on your machine—inspect or edit anytime.",
    screenBg: "bg-[#FAF6EE]",
    topVisual: (
      <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#0A0A0C] shadow-xs">
        <FileText size={17} aria-hidden="true" />
      </span>
    ),
    leftAction: { icon: <Eye size={15} aria-hidden="true" />, label: "Inspect" },
    rightAction: { icon: <Pencil size={15} aria-hidden="true" />, label: "Edit Local" },
  },
  {
    title: "Autonomous Schedules",
    eyecatcher: "24/7 Cron",
    subline: "Background routines run digests, PR checks, and monitoring on schedule even while you're away.",
    screenBg: "bg-[#18181D]",
    screenDark: true,
    topVisual: (
      <span className="flex size-10 items-center justify-center rounded-full border-2 border-white/80 bg-[#0A0A0C] text-white">
        <CalendarClock size={17} aria-hidden="true" />
      </span>
    ),
    leftAction: { icon: <Clock size={15} aria-hidden="true" />, label: "Auto-Run" },
    rightAction: { icon: <RefreshCw size={15} aria-hidden="true" />, label: "On Time" },
  },
  {
    title: "Shared Agent Rooms",
    eyecatcher: "Team Room",
    subline: "Multiple bots collaborate in one shared thread with structured task handoffs and clear ownership.",
    screenBg: "bg-[#E4DBFF]",
    topVisual: (
      <div className="flex items-center justify-center -space-x-2">
        <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#0A0A0C] shadow-xs">
          <Bot size={17} aria-hidden="true" />
        </span>
        <span className="flex size-10 items-center justify-center rounded-full bg-[#0A0A0C] text-white shadow-xs">
          <Users size={17} aria-hidden="true" />
        </span>
      </div>
    ),
    leftAction: { icon: <Users size={15} aria-hidden="true" />, label: "Split Work" },
    rightAction: { icon: <ArrowUpRight size={15} aria-hidden="true" />, label: "Handoff" },
  },
  {
    title: "Desktop & Mobile APK",
    eyecatcher: "QR Pair",
    subline: "Pair your phone over local Wi-Fi or E2E relay with one QR scan—free Windows, Linux & Android.",
    screenBg: "bg-[#FFFFFF]",
    topVisual: (
      <div className="flex items-center justify-center -space-x-2">
        <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#0A0A0C] shadow-xs">
          <Monitor size={17} aria-hidden="true" />
        </span>
        <span className="flex size-10 items-center justify-center rounded-full bg-[#0A0A0C] text-white shadow-xs">
          <Smartphone size={17} aria-hidden="true" />
        </span>
      </div>
    ),
    leftAction: { icon: <QrCode size={15} aria-hidden="true" />, label: "LAN Scan" },
    rightAction: { icon: <Lock size={15} aria-hidden="true" />, label: "E2E Relay" },
  },
];

const CONNECTORS = [
  { name: "Gmail", category: "Email", icon: <GmailBrandIcon size={22} /> },
  { name: "Calendar", category: "Scheduling", icon: <CalendarBrandIcon size={22} /> },
  { name: "Slack", category: "Team Chat", icon: <SlackBrandIcon size={22} /> },
  { name: "Notion", category: "Docs & Wiki", icon: <NotionBrandIcon size={22} /> },
  { name: "GitHub", category: "Repos & PRs", icon: <GitHubBrandIcon size={22} /> },
  { name: "Linear", category: "Issues", icon: <LinearBrandIcon size={22} /> },
  { name: "Figma", category: "Design", icon: <FigmaBrandIcon size={22} /> },
  { name: "Stripe", category: "Billing", icon: <StripeBrandIcon size={22} /> },
];

const TAPE_PROVIDERS: Array<{
  id: "chatgpt" | "claude" | "gemini" | "grok" | "cursor" | "copilot" | "deepseek" | "kimi" | "qwen" | "opencode" | "ollama";
  label: string;
}> = [
  { id: "chatgpt", label: "chatgpt" },
  { id: "claude", label: "claude" },
  { id: "gemini", label: "gemini" },
  { id: "grok", label: "grok" },
  { id: "cursor", label: "cursor" },
  { id: "copilot", label: "copilot" },
  { id: "deepseek", label: "deepseek" },
  { id: "kimi", label: "kimi" },
  { id: "qwen", label: "qwen" },
  { id: "opencode", label: "opencode" },
  { id: "ollama", label: "ollama" },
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

const BLACK_CARD_VARS: React.CSSProperties = {
  ["--color-app" as string]: "#0A0A0C",
  ["--color-card" as string]: "#111114",
  ["--color-panel" as string]: "#16161A",
  ["--color-raised" as string]: "#202026",
  ["--color-ink" as string]: "#FFFFFF",
  ["--color-ink-secondary" as string]: "#D4D4D8",
  ["--color-ink-tertiary" as string]: "#9CA3AF",
  ["--color-hairline" as string]: "rgba(255, 255, 255, 0.22)",
  ["--color-border" as string]: "rgba(255, 255, 255, 0.14)",
};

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
    <article
      data-gsap-card=""
      style={BLACK_CARD_VARS}
      className="group flex flex-col gap-5 rounded-[28px] border border-white/10 bg-[#0A0A0C] p-6 text-white shadow-md transition-transform duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-white/15 bg-[#18181D] text-white">
          {card.icon}
        </span>
        <span className="rounded-full bg-[#18181D] px-3 py-1 text-[11px] font-normal tracking-wide text-[#D4D4D8]">
          {sizeLabel ? `${sizeLabel} · Free` : "Free · Open Source"}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="text-[18px] font-normal tracking-tight text-white">{card.label}</h3>
        <p className="text-[13px] font-light text-[#D4D4D8]">{card.subtitle}</p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <a
          href={href}
          download={fileName}
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-[13px] font-normal text-[#0A0A0C] no-underline transition-colors duration-200 hover:bg-[#E4E4E7] active:scale-[0.98]"
        >
          <Download size={14} aria-hidden="true" />
          {`Download ${card.label}`}
        </a>
        {card.id === "linux" && (
          <a
            href={secondaryDeb ? (secondaryDeb.downloadUrl ?? card.apiPath(secondaryDeb)) : `${GH_RELEASES_DL}/GrabBots-amd64.deb`}
            download={secondaryDeb?.fileName ?? "GrabBots-amd64.deb"}
            className="text-center text-[12px] text-[#D4D4D8] underline underline-offset-2 hover:text-white"
          >
            Download .deb package
          </a>
        )}
      </div>
    </article>
  );
}

export function DuskDownloadPage({
  onNavigate,
  returnToFooter = false,
}: {
  onNavigate?: (path: string) => void;
  returnToFooter?: boolean;
} = {}) {
  const [data, setData] = useState<Payload | null>(null);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [tapePaused, setTapePaused] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollContentRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!returnToFooter) return;
    const footer = scrollContainerRef.current?.querySelector("#web-footer");
    if (footer) {
      requestAnimationFrame(() => footer.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "end" }));
    }
  }, [returnToFooter]);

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
    const content = scrollContentRef.current;
    if (!container || !content) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;
    let started = false;

    const initScroll = () => {
      if (started || disposed) return;
      started = true;
      container.removeEventListener("scroll", initScroll);
      window.removeEventListener("wheel", initScroll);
      window.removeEventListener("touchstart", initScroll);
      window.removeEventListener("pointerdown", initScroll);
      window.removeEventListener("keydown", initScroll);

      void Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]).then(([{ default: Lenis }, { default: gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({
          wrapper: container,
          content,
          lerp: 0.08,
          duration: 1.45,
          wheelMultiplier: 0.85,
          touchMultiplier: 1.1,
          smoothWheel: true,
        });

        lenis.on("scroll", ScrollTrigger.update);

        let rafId = 0;
        const raf = (time: number) => {
          lenis.raf(time);
          rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);

        const mm = gsap.matchMedia();

        mm.add("(min-width: 768px)", () => {
          const cards = gsap.utils.toArray<HTMLElement>("[data-gsap-card]", content);
          cards.forEach((el, idx) => {
            gsap.fromTo(
              el,
              { y: 26, opacity: 1, scale: 0.97 },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: 0.72,
                delay: (idx % 3) * 0.06,
                ease: "power3.out",
                clearProps: "transform",
                scrollTrigger: {
                  trigger: el,
                  scroller: container,
                  start: "top 92%",
                  once: true,
                },
              },
            );
          });
        });

        mm.add("(max-width: 767px)", () => {
          const stackCards = gsap.utils.toArray<HTMLElement>("[data-feature-stack-card]", content);
          stackCards.forEach((el, idx) => {
            const nextCard = stackCards[idx + 1];
            if (!nextCard) return;
            gsap.to(el, {
              scale: 0.96,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: nextCard,
                scroller: container,
                start: "top 82%",
                end: "top 24%",
                scrub: true,
              },
            });
          });
        });

        cleanup = () => {
          mm.revert();
          cancelAnimationFrame(rafId);
          lenis.destroy();
        };
      });
    };

    container.addEventListener("scroll", initScroll, { passive: true, once: true });
    window.addEventListener("wheel", initScroll, { passive: true, once: true });
    window.addEventListener("touchstart", initScroll, { passive: true, once: true });
    window.addEventListener("pointerdown", initScroll, { passive: true, once: true });
    window.addEventListener("keydown", initScroll, { once: true });

    return () => {
      disposed = true;
      container.removeEventListener("scroll", initScroll);
      window.removeEventListener("wheel", initScroll);
      window.removeEventListener("touchstart", initScroll);
      window.removeEventListener("pointerdown", initScroll);
      window.removeEventListener("keydown", initScroll);
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    const content = scrollContentRef.current;
    if (!content) return;
    const targets = Array.from(content.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (targets.length === 0) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      for (const el of targets) el.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { root: scrollContainerRef.current, threshold: 0.15 },
    );
    for (const el of targets) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDownloadMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDownloadMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [downloadMenuOpen]);

  const version = data?.version ?? "0.1.177";
  const winArtifact =
    data?.platforms?.windows?.artifacts?.find((a) => a.fileName.endsWith(".exe")) ??
    data?.platforms?.windows?.artifacts?.[0];
  const linuxAppImage =
    data?.platforms?.linux?.artifacts?.find((a) => a.fileName.endsWith(".AppImage")) ??
    data?.platforms?.linux?.artifacts?.[0];
  const linuxDeb = data?.platforms?.linux?.artifacts?.find((a) => a.fileName.endsWith(".deb"));
  const androidArtifact = data?.platforms?.android?.artifacts?.[0];

  const winHref =
    localDownloadHref(
      data?.platforms?.windows,
      () => winArtifact,
      (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
    ) ?? `${GH_RELEASES_DL}/GrabBots-setup.exe`;

  const linuxAppImageHref =
    localDownloadHref(
      data?.platforms?.linux,
      () => linuxAppImage,
      (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
    ) ?? `${GH_RELEASES_DL}/GrabBots.AppImage`;

  const linuxDebHref =
    localDownloadHref(
      data?.platforms?.linux,
      () => linuxDeb,
      (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
    ) ?? `${GH_RELEASES_DL}/GrabBots-amd64.deb`;

  const androidHref =
    localDownloadHref(
      data?.platforms?.android,
      () => androidArtifact,
      (a) => `/api/grabbots/downloads/file/${encodeURIComponent(a.fileName)}`,
    ) ?? `${GH_RELEASES_DL}/GrabBots.apk`;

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
        ["--color-card" as string]: "#FFFFFF",
        ["--color-panel" as string]: "#FFFFFF",
        ["--color-raised" as string]: "#F4F4F5",
        ["--color-ink" as string]: "#141413",
        ["--color-foreground" as string]: "#141413",
        ["--color-ink-secondary" as string]: "#4A463F",
        ["--color-muted-foreground" as string]: "#4A463F",
        ["--color-ink-tertiary" as string]: "#5E5950",
        ["--color-hairline" as string]: "rgba(20, 20, 19, 0.22)",
        ["--color-border" as string]: "rgba(20, 20, 19, 0.16)",
        fontFamily: "'Poppins', 'Poppins Fallback', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className="relative h-full w-full overflow-y-auto overflow-x-clip bg-[#F0E7D5] text-[#141413]"
    >
      <style>{`
        @media (max-width: 767px) {
          .grab-stack-card {
            position: sticky;
            top: var(--stack-top, 5rem);
            z-index: var(--stack-z, 1);
            transform-origin: center top;
            will-change: transform;
          }
        }
        @keyframes grabTapeScroll {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .grab-tape-track {
          display: flex;
          width: max-content;
          animation: grabTapeScroll 28s linear infinite;
        }
        .grab-tape-track.is-paused {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .grab-tape-track { animation: none; }
        }
      `}</style>

      <div ref={scrollContentRef}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#0A0A0C] focus:px-4 focus:py-2 focus:text-[13px] focus:text-white focus:no-underline"
        >
          Skip to content
        </a>
        {/* ── Minimal clean top bar (non-sticky, no floating overlap) ────── */}
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <a
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-[15px] font-medium tracking-tight text-[#141413] no-underline"
          >
            <EyeTracker size={26} shape="Cube" eyes="Slant" idle />
            <span>GrabBots</span>
          </a>

          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
            <a
              href="#downloads"
              className="rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
            >
              download
            </a>
            <a
              href="/integrations"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate("/integrations");
                }
              }}
              className="hidden rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:inline-block"
            >
              connectors
            </a>
            <a
              href="#features"
              className="hidden rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:inline-block"
            >
              features
            </a>
            <a
              href="#downloads"
              className="ml-1 rounded-full bg-[#0A0A0C] px-4 py-2 text-[13px] font-normal text-white no-underline transition-colors hover:bg-white hover:text-[#141413]"
            >
              get apps
            </a>
          </nav>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-5xl px-4 pb-16 pt-4 sm:px-6 sm:pb-24 sm:pt-8">
          {/* ── Open Hero on Vanilla Cream (NOT inside a card) ─────────────── */}
          <section
            className="relative flex min-h-[calc(100svh-190px)] max-h-[760px] flex-col items-center justify-center pb-10 pt-6 text-center sm:pb-14 sm:pt-10"
          >
            <p className="inline-flex flex-wrap items-center justify-center gap-2 text-[12.5px] font-normal text-[#4A463F]">
              <span>available on</span>
              <span className="inline-flex items-center gap-1 text-[#141413]">
                <Monitor size={12} aria-hidden="true" /> windows
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#141413]">
                <Laptop size={12} aria-hidden="true" /> linux
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#141413]">
                <Smartphone size={12} aria-hidden="true" /> android apk
              </span>
            </p>

            {/* "meet [EyeTracker] GrabBots" */}
            <h1 className="mt-7 flex flex-wrap items-center justify-center gap-3 text-[clamp(44px,8.5vw,88px)] font-light leading-[1] tracking-[-0.04em] text-[#141413] sm:gap-5">
              <span>meet</span>
              <span className="inline-flex items-center justify-center rounded-[22px] bg-[#0A0A0C] p-2.5 shadow-lg">
                <EyeTracker size={56} shape="Cube" eyes="Slant" follow={85} bounce={35} within="body" />
              </span>
              <span className="font-medium">GrabBots</span>
            </h1>

            {/* Real-icon inline provider sentence */}
            <p className="mx-auto mt-6 max-w-3xl text-[clamp(15px,2vw,18px)] font-light leading-[2] text-[#4A463F]">
              the free Grok Bot alternative — your own crew of ai helpers on{" "}
              <ProviderInlineChip id="chatgpt" label="chatgpt" />,
              <ProviderInlineChip id="claude" label="claude" />,
              <ProviderInlineChip id="gemini" label="gemini" />
              or
              <ProviderInlineChip id="grok" label="grok" />
              you already use.
              <br className="hidden sm:inline" /> each has its own computer and memory, so it gets real work done.
            </p>

            {/* Modern Split Download Dropdown + Star on GitHub */}
            <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3">
              <div ref={dropdownRef} className="relative inline-flex items-center">
                <div className="inline-flex overflow-hidden rounded-full bg-[#0A0A0C] text-white shadow-lg">
                  <a
                    href={winHref}
                    download={winArtifact?.fileName ?? "GrabBots-setup.exe"}
                    className="inline-flex min-h-[48px] items-center gap-2 px-6 text-[14px] font-normal text-white no-underline transition-colors hover:bg-[#1E1E24] active:scale-[0.99]"
                  >
                    <Monitor size={15} aria-hidden="true" />
                    download for free
                  </a>
                  <button
                    type="button"
                    aria-label="Choose download platform"
                    aria-expanded={downloadMenuOpen}
                    onClick={() => setDownloadMenuOpen((open) => !open)}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center border-l border-white/15 px-3.5 text-white transition-colors hover:bg-[#1E1E24]"
                  >
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-200 ${downloadMenuOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {downloadMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Download platforms"
                    className="absolute left-0 top-[calc(100%+10px)] z-40 w-64 overflow-hidden rounded-[24px] border border-[#141413]/15 bg-white p-2 text-left text-[#141413] shadow-2xl"
                  >
                    <a
                      role="menuitem"
                      href={winHref}
                      download={winArtifact?.fileName ?? "GrabBots-setup.exe"}
                      onClick={() => setDownloadMenuOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13.5px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <Monitor size={15} aria-hidden="true" />
                        windows
                      </span>
                      <span className="text-[12px] font-light opacity-70">10 and 11</span>
                    </a>
                    <a
                      role="menuitem"
                      href={linuxDebHref}
                      download={linuxDeb?.fileName ?? "GrabBots-amd64.deb"}
                      onClick={() => setDownloadMenuOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13.5px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <Laptop size={15} aria-hidden="true" />
                        linux
                      </span>
                      <span className="text-[12px] font-light opacity-70">.deb</span>
                    </a>
                    <a
                      role="menuitem"
                      href={linuxAppImageHref}
                      download={linuxAppImage?.fileName ?? "GrabBots.AppImage"}
                      onClick={() => setDownloadMenuOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13.5px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <Laptop size={15} aria-hidden="true" />
                        linux
                      </span>
                      <span className="text-[12px] font-light opacity-70">.appimage</span>
                    </a>
                    <a
                      role="menuitem"
                      href={androidHref}
                      download={androidArtifact?.fileName ?? "GrabBots.apk"}
                      onClick={() => setDownloadMenuOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13.5px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <Smartphone size={15} aria-hidden="true" />
                        android
                      </span>
                      <span className="text-[12px] font-light opacity-70">.apk</span>
                    </a>
                    <div className="my-1 border-t border-[#141413]/10" />
                    <a
                      role="menuitem"
                      href="#downloads"
                      onClick={() => setDownloadMenuOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13.5px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
                    >
                      <span>all downloads</span>
                      <span className="text-[12px] font-light opacity-70">v{version}</span>
                    </a>
                  </div>
                )}
              </div>

              <a
                href={GH_REPO}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#141413]/15 bg-white px-6 text-[14px] font-normal text-[#141413] no-underline shadow-sm transition-colors duration-200 hover:border-[#0A0A0C] hover:bg-[#0A0A0C] hover:text-white active:scale-[0.98]"
              >
                <Star size={15} aria-hidden="true" />
                star on github
              </a>
            </div>

            <p className="mt-4 text-[12px] font-light text-[#5E5950]">
              free for personal use · bring your own models · v{version}
            </p>
          </section>

          {/* ── Interactive Product Screens (peeks right below hero & rises on scroll) ── */}
          <div className="mt-10 sm:mt-12">
            <ProductShowcaseScreens />
          </div>

          {/* ── "bring the ai you already pay for." + Tilted Moving Tape ───── */}
          <section
            data-reveal=""
            className="grab-reveal mt-20 sm:mt-28"
            aria-labelledby="byos-tape-heading"
          >
            <h2
              id="byos-tape-heading"
              className="max-w-lg text-[clamp(28px,4.5vw,48px)] font-light leading-[1.08] tracking-[-0.035em] text-[#141413]"
            >
              bring the ai you already pay for.
            </h2>

            {/* Tilted moving marquee tape — full-viewport edge-to-edge */}
            <div className="relative left-1/2 mt-10 w-screen -translate-x-1/2 overflow-hidden py-6">
              <div
                style={{ ["--color-ink" as string]: "#141413", ["--color-panel" as string]: "#FFFFFF" }}
                className="-rotate-[1.8deg] scale-[1.02] border-y border-[#141413]/10 bg-[#DDD2FF] py-3.5 shadow-sm"
              >
                <div className={`grab-tape-track items-center gap-4 ${tapePaused ? "is-paused" : ""}`}>
                  {[...TAPE_PROVIDERS, ...TAPE_PROVIDERS, ...TAPE_PROVIDERS].map((item, idx) => (
                    <span
                      key={`${item.id}-${idx}`}
                      className="inline-flex shrink-0 items-center gap-2.5 rounded-2xl border border-[#141413]/10 bg-white px-4 py-2 text-[15px] font-normal text-[#141413] shadow-2xs"
                    >
                      <ProviderBrandIcon id={item.id} size={18} />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 text-[13.5px] font-light leading-relaxed text-[#4A463F] sm:grid-cols-3">
              <p>sign in once with the ai you like best, and every helper can use it.</p>
              <p>a different model for each helper. swap any time and it keeps its chats, files, and memory.</p>
              <div className="flex flex-col items-start gap-2">
                <p>or bring an api key, or a local model you run yourself via ollama.</p>
                <button
                  type="button"
                  onClick={() => setTapePaused((p) => !p)}
                  className="cursor-pointer font-mono text-[12px] text-[#141413] underline decoration-dotted underline-offset-4 hover:opacity-70"
                >
                  {tapePaused ? "resume the tape" : "pause the tape"}
                </button>
              </div>
            </div>
          </section>

          {/* ── Connectors & 60+ Apps ──────────────────────────────────────── */}
          <section
            id="connectors"
            className="mt-20 scroll-mt-12 sm:mt-28"
            aria-labelledby="connectors-heading"
          >
            <div
              data-gsap-card=""
              style={BLACK_CARD_VARS}
              className="overflow-hidden rounded-[32px] border border-white/10 bg-[#0A0A0C] p-6 text-white shadow-xl sm:p-8"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-normal uppercase tracking-[0.18em] text-[#D4D4D8]">
                    <Plug size={12} aria-hidden="true" />
                    Connectors &amp; 60+ Apps
                  </span>
                  <h2
                    id="connectors-heading"
                    className="mt-2 text-[clamp(24px,3.8vw,38px)] font-light tracking-[-0.03em] text-white"
                  >
                    you can call them too. and they plug into 60+ apps.
                  </h2>
                </div>
                <p className="max-w-sm text-[13px] font-light text-[#D4D4D8]">
                  Connect Gmail, Google Calendar, Slack, Notion, GitHub, Linear, Figma, Stripe, and MCP servers with one click.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {CONNECTORS.map((app) => (
                  <a
                    key={app.name}
                    href="/integrations"
                    data-gsap-card=""
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111114] px-3.5 py-3 text-white no-underline transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#1A1A20]"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs">
                      {app.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-normal text-white">{app.name}</div>
                      <div className="truncate text-[11px] font-light text-[#9CA3AF]">{app.category}</div>
                    </div>
                  </a>
                ))}
              </div>

              <div className="mt-5 flex justify-end">
                <a
                  href="/integrations"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12px] font-normal text-[#0A0A0C] no-underline transition-colors duration-200 hover:bg-[#E4E4E7]"
                >
                  <span>+52 apps</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>

          {/* ── What GrabBots Can Actually Do ──────────────────────────────── */}
          <section
            id="features"
            className="mt-20 scroll-mt-12 sm:mt-24"
            aria-labelledby="features-heading"
          >
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[13px] font-medium tracking-tight text-[#141413]">
                  What GrabBots Does
                </p>
                <h2
                  id="features-heading"
                  className="mt-2 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[#141413]"
                >
                  Real agents with real tools — under your roof.
                </h2>
              </div>
              <p className="max-w-sm text-[13px] font-light text-[#4A463F]">
                Not a wrapper around one chat tab. Each workspace gives your assistant real tools and persistent memory.
              </p>
            </div>

            <section
              data-reveal=""
              className="grab-reveal mb-12 rounded-[30px] border border-[#141413]/10 bg-white/80 px-6 py-8 shadow-xs backdrop-blur-sm sm:px-10 sm:py-10"
            >
              <p className="max-w-3xl text-[clamp(22px,3.2vw,34px)] font-normal leading-[1.35] tracking-[-0.03em] text-[#141413]">
                text a bot{" "}
                <span aria-hidden="true" className="mx-1 inline-flex items-center gap-1.5 align-middle">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
                    <Bot size={16} strokeWidth={2.1} className="grab-icon-bot" />
                  </span>
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-sm">
                    <Zap size={15} strokeWidth={2.2} className="grab-icon-zap" />
                  </span>
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#10B981] text-white shadow-sm">
                    <Sparkles size={15} strokeWidth={2.1} className="grab-icon-sparkle" />
                  </span>
                </span>{" "}
                what you need. it does the work on its own computer{" "}
                <span aria-hidden="true" className="mx-1 inline-flex size-8 items-center justify-center rounded-xl bg-[#0A0A0C] align-middle text-[#7DD3FC] shadow-sm">
                  <Monitor size={16} strokeWidth={2.1} className="grab-icon-monitor" />
                </span>{" "}
                and remembers how you like things done{" "}
                <span aria-hidden="true" className="mx-1 inline-flex size-8 items-center justify-center rounded-xl bg-[#FEF3C7] align-middle text-[#B45309] shadow-sm">
                  <FileText size={16} strokeWidth={2.1} className="grab-icon-note" />
                </span>
                .
              </p>
            </section>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITY_CARDS.map((card, idx) => {
                const screenInk = card.screenDark ? "text-[#FFFFFF]" : "text-[#0A0A0C]";
                const rivetCls = card.screenDark ? "bg-white" : "bg-[#0A0A0C]";

                return (
                  <article
                    key={card.title}
                    data-gsap-card=""
                    data-feature-stack-card=""
                    style={{
                      ["--stack-top" as string]: "76px",
                      ["--stack-z" as string]: idx + 1,
                    }}
                    className="grab-stack-card flex h-full flex-col overflow-hidden rounded-[34px] bg-[#0A0A0C] p-3 pb-0 text-white opacity-100 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:-translate-y-1 hover:scale-[1.01] max-md:sticky max-md:top-[var(--stack-top)] max-md:z-[var(--stack-z)] max-md:mb-6 max-md:h-[328px]"
                  >
                    <div
                      className={`relative flex min-h-[246px] flex-1 flex-col items-center justify-center gap-3 rounded-[24px] px-6 py-7 text-center ${card.screenBg} ${screenInk}`}
                    >
                      <span aria-hidden="true" className={`absolute left-4 top-4 size-1.5 rounded-full ${rivetCls}`} />
                      <span aria-hidden="true" className={`absolute right-4 top-4 size-1.5 rounded-full ${rivetCls}`} />
                      <span aria-hidden="true" className={`absolute bottom-4 left-4 size-1.5 rounded-full ${rivetCls}`} />
                      <span aria-hidden="true" className={`absolute bottom-4 right-4 size-1.5 rounded-full ${rivetCls}`} />

                      {card.topVisual}

                      <div className="space-y-1">
                        <h3 className={`text-[13px] font-semibold tracking-tight ${screenInk}`}>
                          {card.title}
                        </h3>
                        <div className={`text-[clamp(28px,3.1vw,36px)] font-bold leading-none tracking-[-0.04em] ${screenInk}`}>
                          {card.eyecatcher}
                        </div>
                        <p className={`pt-0.5 text-[14px] font-medium ${screenInk}`}>
                          {card.subline}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 divide-x divide-white/20 bg-[#0A0A0C] py-4 text-[14px] font-medium text-white">
                      <div className="flex items-center justify-center gap-2 px-3">
                        {card.leftAction.icon}
                        <span>{card.leftAction.label}</span>
                      </div>
                      <div className="flex items-center justify-center gap-2 px-3">
                        {card.rightAction.icon}
                        <span>{card.rightAction.label}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* ── Platform Downloads ─────────────────────────────────────────── */}
          <section
            id="downloads"
            className="mt-20 scroll-mt-12 sm:mt-24"
            aria-labelledby="downloads-heading"
          >
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
              <h2
                id="downloads-heading"
                className="text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[#141413]"
              >
                Download GrabBots
              </h2>
              <span className="text-[13px] text-[#4A463F]">v{version}</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card) => (
                <PackageCard key={card.id} card={card} />
              ))}
            </div>

            <p className="mt-6 text-center text-[12px] font-light text-[#4A463F]">
              All packages are published on{" "}
              <a
                href={GH_RELEASES_PAGE}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-[#141413]"
              >
                GitHub Releases
              </a>
              . Automated, reproducible builds for Windows, Linux, and Android APK.
            </p>
          </section>
        </main>

        {/* ── Fixed FuzzyCritterFooter (black GrabBots wordmark) ──────────── */}
        <LazyFuzzyCritterFooter
          wordmark="GrabBots"
          name="GrabBots"
          tagline="The free Grok Bot alternative — your AI workspace on Windows, Linux, and Android APK."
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
                { label: "Connectors", href: "#connectors" },
                { label: "Product Screens", href: "#screens" },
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
                { label: "GitHub", href: GH_REPO },
                { label: "Releases", href: GH_RELEASES_PAGE },
                { label: "Contributing", href: "https://github.com/GrabbyGrabby/GrabBots/blob/main/CONTRIBUTING.md" },
              ],
            },
          ]}
        />
        <WebDirectoryFooter onNavigate={onNavigate ?? ((p) => { window.location.href = p; })} />
      </div>
    </div>
  );
}
