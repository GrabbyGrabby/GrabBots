import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { motion } from "framer-motion";
import {
  Bot,
  Calendar,
  CalendarClock,
  ChevronDown,
  Cpu,
  Download,
  Figma,
  FileText,
  GitBranch,
  Github,
  Laptop,
  Layers,
  Mail,
  MessageSquare,
  Monitor,
  NotebookText,
  Plug,
  ShieldCheck,
  Smartphone,
  Star,
  Terminal,
} from "lucide-react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

import { EyeTracker } from "@/components/EyeTracker";
import FuzzyCritterFooter from "@/components/ui/fuzzy-critter-footer";
import { ProductShowcaseScreens } from "./ProductShowcaseScreens";

const GH_REPO = "https://github.com/GrabbyGrabby/GrabBots";
const GH_RELEASES_DL = "https://github.com/GrabbyGrabby/GrabBots/releases/latest/download";
const GH_RELEASES_PAGE = "https://github.com/GrabbyGrabby/GrabBots/releases";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
      "Every agent gets its own workspace, shell, and live browser with screen streaming, file diffs, and human-in-the-loop approvals.",
    icon: <Terminal size={19} aria-hidden="true" />,
  },
  {
    title: "Persistent Editable Memory",
    badge: "SOUL.md & Context",
    description:
      "Agents remember preferences, codebases, and past decisions in plain readable markdown files stored directly on your machine.",
    icon: <FileText size={19} aria-hidden="true" />,
  },
  {
    title: "Autonomous Schedules & Cron",
    badge: "24/7 Routines",
    description:
      "Schedule morning digests, PR monitors, release checks, and recurring tasks that run automatically on time.",
    icon: <CalendarClock size={19} aria-hidden="true" />,
  },
  {
    title: "Shared Multi-Agent Rooms",
    badge: "Live Handoffs",
    description:
      "Pull specialized assistants into one room to split work, review diffs, and coordinate tasks together.",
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

const CONNECTORS = [
  { name: "Gmail", category: "Email", color: "#EA4335", icon: <Mail size={18} aria-hidden="true" /> },
  { name: "Calendar", category: "Scheduling", color: "#60A5FA", icon: <Calendar size={18} aria-hidden="true" /> },
  { name: "Slack", category: "Team Chat", color: "#F472B6", icon: <MessageSquare size={18} aria-hidden="true" /> },
  { name: "Notion", category: "Docs & Wiki", color: "#FFFFFF", icon: <NotebookText size={18} aria-hidden="true" /> },
  { name: "GitHub", category: "Repos & PRs", color: "#FFFFFF", icon: <Github size={18} aria-hidden="true" /> },
  { name: "Linear", category: "Issues", color: "#818CF8", icon: <GitBranch size={18} aria-hidden="true" /> },
  { name: "Figma", category: "Design", color: "#C084FC", icon: <Figma size={18} aria-hidden="true" /> },
  { name: "Composio + MCP", category: "60+ Apps", color: "#34D399", icon: <Layers size={18} aria-hidden="true" /> },
];

const AI_PROVIDERS = [
  "ChatGPT",
  "Claude",
  "Gemini",
  "Grok",
  "Cursor",
  "Copilot",
  "DeepSeek",
  "Kimi",
  "Qwen",
  "OpenCode",
  "Ollama",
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

function PackageCard({ card, index }: { card: PkgCard; index: number }) {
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
    <motion.article
      style={BLACK_CARD_VARS}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: EASE_OUT }}
      className="group flex flex-col gap-5 rounded-[28px] border border-white/10 bg-[#0A0A0C] p-6 text-white shadow-md transition-shadow duration-200 hover:shadow-xl active:scale-[0.99]"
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
          className="inline-flex items-center justify-center gap-2 rounded-full border border-white bg-white px-6 py-3 text-[13px] font-normal text-[#0A0A0C] no-underline transition-colors duration-200 hover:bg-[#0A0A0C] hover:text-white active:scale-[0.98]"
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
    </motion.article>
  );
}

export function DuskDownloadPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [navHidden, setNavHidden] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollContentRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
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
    const content = scrollContentRef.current;
    if (!container || !content) return;

    const onScroll = () => {
      const top = container.scrollTop;
      const shouldHide = top > lastScrollTop.current && top > 110;
      lastScrollTop.current = top;
      setNavHidden((prev) => (prev === shouldHide ? prev : shouldHide));
    };
    container.addEventListener("scroll", onScroll, { passive: true });

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return () => container.removeEventListener("scroll", onScroll);
    }

    const lenis = new Lenis({
      wrapper: container,
      content,
      duration: 1.1,
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      container.removeEventListener("scroll", onScroll);
    };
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
        ["--color-ink-tertiary" as string]: "#756F64",
        ["--color-hairline" as string]: "rgba(20, 20, 19, 0.22)",
        ["--color-border" as string]: "rgba(20, 20, 19, 0.16)",
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className="relative h-full w-full overflow-y-auto overflow-x-hidden bg-[#F0E7D5] text-[#141413]"
    >
      <div ref={scrollContentRef}>
        {/* ── Smart-scroll floating pill navbar ───────────────────────────── */}
        <div
          className={`sticky top-0 z-30 flex justify-center px-3 pt-3 pb-2 pointer-events-none transition-all duration-300 sm:px-4 sm:pt-4 ${
            navHidden ? "-translate-y-20 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          <header className="pointer-events-auto flex max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-full border border-[#141413]/15 bg-white/95 px-2.5 py-1.5 shadow-lg backdrop-blur-md sm:gap-3 sm:px-4 sm:py-2">
            <a
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-full px-2.5 py-1 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
            >
              <EyeTracker size={22} shape="Cube" eyes="Slant" idle />
              <span className="hidden sm:inline">GrabBots</span>
            </a>

            <nav className="flex items-center gap-0.5 text-[12px] sm:gap-1 sm:text-[13px]" aria-label="Primary">
              <a
                href="#features"
                className="rounded-full px-2.5 py-1.5 font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:px-3"
              >
                Features
              </a>
              <a
                href="#connectors"
                className="hidden rounded-full px-3 py-1.5 font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white md:block"
              >
                Connectors
              </a>
              <a
                href="#screens"
                className="rounded-full px-2.5 py-1.5 font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:px-3"
              >
                Screens
              </a>
              <a
                href="#downloads"
                className="rounded-full px-2.5 py-1.5 font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:px-3"
              >
                Downloads
              </a>
              <a
                href={GH_REPO}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden rounded-full px-3 py-1.5 font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:block"
              >
                GitHub
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 border-l border-[#141413]/15 pl-2">
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="cursor-pointer rounded-full px-2.5 py-1.5 text-[12px] font-normal text-[#141413] transition-colors hover:bg-[#0A0A0C] hover:text-white sm:px-3 sm:text-[13px]"
                  >
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button
                    type="button"
                    className="cursor-pointer rounded-full bg-[#0A0A0C] px-3 py-1.5 text-[12px] font-normal text-white transition-opacity hover:opacity-90 sm:text-[13px]"
                  >
                    Get started
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <a
                  href="#downloads"
                  className="rounded-full bg-[#0A0A0C] px-3 py-1.5 text-[12px] font-normal text-white no-underline transition-opacity hover:opacity-90 sm:text-[13px]"
                >
                  Get Apps
                </a>
                <UserButton />
              </Show>
            </div>
          </header>
        </div>

        <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
          {/* ── Hero section ───────────────────────────────────────────────── */}
          <motion.section
            style={BLACK_CARD_VARS}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            className="relative flex flex-col items-center rounded-[36px] border border-white/10 bg-[#0A0A0C] px-5 py-12 text-center text-white shadow-xl sm:px-10 sm:py-16"
          >
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: EASE_OUT }}
              className="text-[clamp(48px,9vw,92px)] font-medium leading-[0.98] tracking-[-0.04em] text-white"
              style={{ fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
            >
              GrabBots
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: EASE_OUT }}
              className="mt-4 max-w-3xl text-[clamp(24px,4.2vw,42px)] font-light leading-[1.15] tracking-[-0.03em] text-white"
            >
              The free Grok Bot alternative{" "}
              <span className="text-[#A1A1AA]">— on your own AI.</span>
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: EASE_OUT }}
              className="mx-auto mt-5 max-w-2xl text-[clamp(15px,2vw,18px)] font-light leading-[1.6] text-[#D4D4D8]"
            >
              Run AI assistants on your own Windows or Linux machine and pair your Android APK in one QR scan.
              Bring Claude, ChatGPT, Grok, Gemini, or local Ollama models with isolated workspaces, live browsers,
              60+ app connectors, and zero cloud token markups.
            </motion.p>

            {/* Modern Split Download Dropdown + Star on GitHub */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: EASE_OUT }}
              className="mt-8 flex w-full flex-wrap items-center justify-center gap-3"
            >
              <div ref={dropdownRef} className="relative inline-flex items-center">
                <div className="inline-flex overflow-hidden rounded-full border border-white bg-white text-[#0A0A0C] shadow-lg">
                  <a
                    href={winHref}
                    download={winArtifact?.fileName ?? "GrabBots-setup.exe"}
                    className="inline-flex min-h-[46px] items-center gap-2 px-6 text-[14px] font-normal text-[#0A0A0C] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white active:scale-[0.99]"
                  >
                    <Monitor size={15} aria-hidden="true" />
                    download for free
                  </a>
                  <button
                    type="button"
                    aria-label="Choose download platform"
                    aria-expanded={downloadMenuOpen}
                    onClick={() => setDownloadMenuOpen((open) => !open)}
                    className="inline-flex min-h-[46px] cursor-pointer items-center justify-center border-l border-[#0A0A0C]/15 px-3.5 text-[#0A0A0C] transition-colors hover:bg-[#0A0A0C] hover:text-white"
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
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white px-6 text-[14px] font-normal text-[#0A0A0C] no-underline transition-colors duration-200 hover:border-white hover:bg-[#0A0A0C] hover:text-white active:scale-[0.98]"
              >
                <Star size={15} aria-hidden="true" />
                star on github
              </a>
            </motion.div>

            <p className="mt-7 text-[12px] font-light text-[#9CA3AF]">
              Native apps only (Windows · Linux · Android APK) · v{version} · Apache 2.0
            </p>
          </motion.section>

          {/* ── What GrabBots Can Actually Do ──────────────────────────────── */}
          <motion.section
            id="features"
            className="mt-16 scroll-mt-24 sm:mt-20"
            aria-labelledby="features-heading"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
          >
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center rounded-full border border-[#141413]/20 bg-white/80 px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[#141413]">
                  What GrabBots Does
                </span>
                <h2
                  id="features-heading"
                  className="mt-3 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[#141413]"
                >
                  Real agents with real tools — under your roof.
                </h2>
              </div>
              <p className="max-w-sm text-[13px] font-light text-[#4A463F]">
                Not a wrapper around one chat tab. Each workspace gives your assistant real tools and persistent memory.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITY_CARDS.map((card, index) => (
                <motion.article
                  key={card.title}
                  style={BLACK_CARD_VARS}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.5, delay: index * 0.05, ease: EASE_OUT }}
                  className="flex flex-col gap-4 rounded-[28px] border border-white/10 bg-[#0A0A0C] p-6 text-white shadow-md transition-shadow duration-200 hover:shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-10 items-center justify-center rounded-2xl border border-white/15 bg-[#18181D] text-white">
                      {card.icon}
                    </span>
                    <span className="rounded-full bg-[#18181D] px-3 py-1 text-[11px] font-normal text-[#D4D4D8]">
                      {card.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-[17px] font-normal tracking-tight text-white">{card.title}</h3>
                    <p className="mt-1.5 text-[13px] font-light leading-relaxed text-[#D4D4D8]">
                      {card.description}
                    </p>
                  </div>
                </motion.article>
              ))}
            </div>
          </motion.section>

          {/* ── Connectors & Bring Your Own AI ─────────────────────────────── */}
          <motion.section
            id="connectors"
            className="mt-16 scroll-mt-24 sm:mt-20"
            aria-labelledby="connectors-heading"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
          >
            <div
              style={BLACK_CARD_VARS}
              className="overflow-hidden rounded-[32px] border border-white/10 bg-[#0A0A0C] p-6 text-white shadow-xl sm:p-8"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#16161A] px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[#D4D4D8]">
                    <Plug size={12} aria-hidden="true" />
                    Connectors &amp; Providers
                  </span>
                  <h2
                    id="connectors-heading"
                    className="mt-3 text-[clamp(24px,3.8vw,38px)] font-light tracking-[-0.03em] text-white"
                  >
                    Plug into 60+ apps. Bring the AI you already pay for.
                  </h2>
                </div>
                <p className="max-w-sm text-[13px] font-light text-[#D4D4D8]">
                  Connect Gmail, Calendar, Slack, Notion, GitHub, Linear, Figma, and MCP tools — plus every major AI plan.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {CONNECTORS.map((app, index) => (
                  <motion.div
                    key={app.name}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -2 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: index * 0.03, ease: EASE_OUT }}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111114] px-3.5 py-3 transition-colors hover:bg-[#1A1A20]"
                  >
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A20]"
                      style={{ color: app.color }}
                    >
                      {app.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-normal text-white">{app.name}</div>
                      <div className="truncate text-[11px] font-light text-[#9CA3AF]">{app.category}</div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-white/10 bg-[#111114] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-normal uppercase tracking-[0.14em] text-[#9CA3AF]">
                  <span>Supported AI Plans &amp; Local Models</span>
                  <span className="text-white">Sign in once · Swap anytime</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {AI_PROVIDERS.map((provider) => (
                    <span
                      key={provider}
                      className="rounded-full border border-white/15 bg-white px-3.5 py-1.5 text-[12.5px] font-normal text-[#0A0A0C] transition-colors duration-200 hover:bg-[#0A0A0C] hover:text-white"
                    >
                      {provider}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* ── Interactive Product Screens ────────────────────────────────── */}
          <ProductShowcaseScreens />

          {/* ── Platform Downloads ─────────────────────────────────────────── */}
          <motion.section
            id="downloads"
            className="mt-16 scroll-mt-24 sm:mt-20"
            aria-labelledby="downloads-heading"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
          >
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <span className="inline-flex items-center rounded-full border border-[#141413]/20 bg-white/80 px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[#141413]">
                  Native Clients Only
                </span>
                <h2
                  id="downloads-heading"
                  className="mt-3 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[#141413]"
                >
                  Download GrabBots
                </h2>
              </div>
              <span className="text-[13px] text-[#4A463F]">v{version}</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card, index) => (
                <PackageCard key={card.id} card={card} index={index} />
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
          </motion.section>
        </main>

        {/* ── Fixed FuzzyCritterFooter (black GrabBots wordmark) ──────────── */}
        <FuzzyCritterFooter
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
      </div>
    </div>
  );
}
