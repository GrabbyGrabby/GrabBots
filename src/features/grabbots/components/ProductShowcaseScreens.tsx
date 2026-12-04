import { useState } from "react";
import { motion } from "framer-motion";
import {
  Bot,
  CalendarClock,
  Check,
  Cpu,
  FolderGit2,
  Globe,
  Lock,
  Monitor,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import { InteractiveBotAvatar } from "@/components/InteractiveBotAvatar";

type ScreenId = "squad" | "computer" | "mobile" | "memory";

interface ScreenTab {
  id: ScreenId;
  label: string;
  eyebrow: string;
  title: string;
  summary: string;
  icon: React.ReactNode;
}

const SCREEN_TABS: ScreenTab[] = [
  {
    id: "squad",
    label: "Squad Chat",
    eyebrow: "Multi-Bot Rooms",
    title: "Your AI contacts, each with their own job",
    summary:
      "Chat with specialized bots one-on-one or pull them into a shared room where they split tasks, edit code, and report progress.",
    icon: <Bot size={15} aria-hidden="true" />,
  },
  {
    id: "computer",
    label: "Own PC & Browser",
    eyebrow: "CUA Computer Control",
    title: "Watch every click, terminal command, and browser tab",
    summary:
      "Every bot gets an isolated workspace, shell, and live browser with step-by-step visibility and instant human approval.",
    icon: <Monitor size={15} aria-hidden="true" />,
  },
  {
    id: "mobile",
    label: "Android APK",
    eyebrow: "QR Pairing & Relay",
    title: "Scan once to carry your squad in your pocket",
    summary:
      "Pair the native Android APK directly to your Windows or Linux host via QR code over local Wi-Fi or end-to-end encrypted relay.",
    icon: <Smartphone size={15} aria-hidden="true" />,
  },
  {
    id: "memory",
    label: "BYOS & Memory",
    eyebrow: "Zero Token Markup",
    title: "Bring your own AI plans, editable memory, and cron",
    summary:
      "Connect Claude, ChatGPT, Grok, Gemini, or local Ollama models. Keep persistent memory files and scheduled routines under your control.",
    icon: <Cpu size={15} aria-hidden="true" />,
  },
];

function SquadScreenPreview() {
  return (
    <div className="grid min-h-[340px] grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--color-hairline)]/40 bg-[var(--color-app)] md:grid-cols-[220px_1fr]">
      <aside className="flex flex-col gap-2 border-b border-[var(--color-hairline)]/30 bg-[var(--color-panel)] p-3.5 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-1.5 pb-1">
          <span className="text-[11px] font-normal uppercase tracking-[0.16em] text-[var(--color-ink-tertiary)]">
            Active Squad
          </span>
          <span className="rounded-full bg-[var(--color-raised)] px-2 py-0.5 text-[10px] text-[var(--color-ink-secondary)]">
            4 online
          </span>
        </div>
        {[
          { name: "Xerxes", role: "Lead Engineer", type: "controller", color: "#377FE6", state: "working", active: true },
          { name: "Knull", role: "Browser Agent", type: "cat", color: "#8057C8", state: "happy", active: false },
          { name: "Zeus", role: "Research & Docs", type: "bunny", color: "#E5634E", state: "idle", active: false },
          { name: "Kraken", role: "Release Ops", type: "egg", color: "#14b3b0", state: "idle", active: false },
        ].map((bot) => (
          <div
            key={bot.name}
            className={`flex items-center gap-2.5 rounded-2xl px-2.5 py-2 transition-colors ${
              bot.active
                ? "border border-[var(--color-hairline)]/50 bg-[var(--color-card)] shadow-xs"
                : "hover:bg-[var(--color-raised)]/60"
            }`}
          >
            <InteractiveBotAvatar
              type={bot.type}
              name={bot.name}
              color={bot.color}
              size={30}
              state={bot.state}
              trackPointer
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-normal text-[var(--color-ink)]">{bot.name}</div>
              <div className="truncate text-[11px] font-light text-[var(--color-ink-secondary)]">{bot.role}</div>
            </div>
          </div>
        ))}
      </aside>

      <div className="flex flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-hairline)]/30 pb-3">
          <div className="flex items-center gap-2.5">
            <InteractiveBotAvatar type="controller" name="Xerxes" color="#377FE6" size={26} state="working" trackPointer />
            <div>
              <div className="text-[13px] font-normal text-[var(--color-ink)]"># release-mobile-apk</div>
              <div className="text-[11px] font-light text-[var(--color-ink-tertiary)]">
                Claude Sonnet · Local workspace
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-raised)] px-2.5 py-1 text-[11px] text-[var(--color-ink-secondary)]">
            <FolderGit2 size={12} aria-hidden="true" />
            isolated worktree
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <div className="self-end rounded-2xl rounded-br-md bg-[var(--color-ink)] px-3.5 py-2 text-[12.5px] font-light text-[var(--color-app)]">
            Fix QR pairing on the Android APK and run the typecheck.
          </div>

          <div className="flex items-start gap-2.5">
            <InteractiveBotAvatar type="controller" name="Xerxes" color="#377FE6" size={28} state="happy" trackPointer />
            <div className="flex flex-1 flex-col gap-2 rounded-2xl rounded-tl-md border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-3.5">
              <p className="text-[12.5px] font-light leading-relaxed text-[var(--color-ink)]">
                Updated <code className="rounded bg-[var(--color-raised)] px-1.5 py-0.5 text-[11px]">PairPage.tsx</code>{" "}
                so scanned QR links pair directly via <code className="rounded bg-[var(--color-raised)] px-1.5 py-0.5 text-[11px]">/api/auth/pair</code> instead of navigating away from Capacitor.
              </p>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-panel)] px-3 py-2 text-[11px] text-[var(--color-ink-secondary)]">
                <Terminal size={12} aria-hidden="true" />
                <span className="font-mono">pnpm exec tsc --noEmit</span>
                <span className="ml-auto inline-flex items-center gap-1 text-emerald-500">
                  <Check size={12} aria-hidden="true" />
                  0 errors
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-panel)] px-4 py-2 text-[12px] text-[var(--color-ink-tertiary)]">
          <span>Message @Xerxes or @Knull...</span>
          <span className="rounded-full bg-[var(--color-raised)] px-2.5 py-0.5 text-[11px] text-[var(--color-ink-secondary)]">
            BYOS Ready
          </span>
        </div>
      </div>
    </div>
  );
}

function ComputerScreenPreview() {
  return (
    <div className="grid min-h-[340px] grid-cols-1 gap-3 rounded-[22px] border border-[var(--color-hairline)]/40 bg-[var(--color-app)] p-4 md:grid-cols-[1.25fr_0.95fr]">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-panel)]">
        <div className="flex items-center gap-2 border-b border-[var(--color-hairline)]/30 px-3.5 py-2.5">
          <span className="size-2 rounded-full bg-rose-400/80" />
          <span className="size-2 rounded-full bg-amber-400/80" />
          <span className="size-2 rounded-full bg-emerald-400/80" />
          <span className="ml-2 flex flex-1 items-center gap-1.5 rounded-full bg-[var(--color-raised)] px-3 py-1 text-[11px] text-[var(--color-ink-secondary)]">
            <Globe size={11} aria-hidden="true" />
            Live Bot Browser · Sandboxed Viewport
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-between gap-4 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <InteractiveBotAvatar type="cat" name="Knull" color="#8057C8" size={34} state="working" trackPointer />
              <div>
                <div className="text-[13px] font-normal text-[var(--color-ink)]">Knull is driving agent-browser</div>
                <div className="text-[11px] font-light text-[var(--color-ink-secondary)]">
                  Checking GitHub Release artifacts &amp; verifying checksums
                </div>
              </div>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10.5px] text-emerald-400">
              Live stream
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: "DOM Snapshot", value: "38 interactive nodes" },
              { label: "Viewport", value: "1280 × 720 · Headless" },
              { label: "Workspace", value: "Isolated container" },
              { label: "Network Guard", value: "Domain allowlist on" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-card)] p-2.5"
              >
                <div className="text-[10.5px] font-light text-[var(--color-ink-tertiary)]">{stat.label}</div>
                <div className="mt-0.5 text-[12px] font-normal text-[var(--color-ink)]">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-4">
        <div>
          <div className="text-[11px] font-normal uppercase tracking-[0.15em] text-[var(--color-ink-tertiary)]">
            Action Timeline
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {[
              { step: "Opened build-releases workflow", done: true },
              { step: "Downloaded GrabBots.apk artifact", done: true },
              { step: "Requesting permission to install via ADB", done: false },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-center gap-2 rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-panel)] px-3 py-2 text-[12px] font-light text-[var(--color-ink)]"
              >
                <span
                  className={`size-2 shrink-0 rounded-full ${
                    item.done ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>{item.step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-panel)] p-3">
          <div className="flex items-center gap-2 text-[12px] font-normal text-[var(--color-ink)]">
            <ShieldCheck size={14} aria-hidden="true" />
            Human-in-the-loop approval
          </div>
          <p className="mt-1 text-[11px] font-light text-[var(--color-ink-secondary)]">
            Sensitive shell or device actions pause until you approve.
          </p>
          <div className="mt-2.5 flex gap-2">
            <span className="rounded-full bg-[var(--color-ink)] px-3 py-1 text-[11px] text-[var(--color-app)]">
              Allow once
            </span>
            <span className="rounded-full border border-[var(--color-hairline)]/50 px-3 py-1 text-[11px] text-[var(--color-ink-secondary)]">
              Deny
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileScreenPreview() {
  return (
    <div className="grid min-h-[340px] grid-cols-1 items-center gap-5 rounded-[22px] border border-[var(--color-hairline)]/40 bg-[var(--color-app)] p-5 md:grid-cols-[1fr_250px]">
      <div className="flex flex-col gap-3">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-raised)] px-3 py-1 text-[11px] text-[var(--color-ink-secondary)]">
          <Lock size={12} aria-hidden="true" />
          End-to-end encrypted relay + LAN pairing
        </div>
        <h4 className="text-[20px] font-light tracking-tight text-[var(--color-ink)]">
          Pair your Android APK in one scan
        </h4>
        <p className="text-[13px] font-light leading-relaxed text-[var(--color-ink-secondary)]">
          Open GrabBots on Windows or Linux, show the pairing QR code, and scan it inside the Android APK.
          Your phone connects straight to your host via <code className="rounded bg-[var(--color-raised)] px-1 py-0.5 text-[11px]">/api/auth/pair</code> — no cloud account required on your LAN.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--color-hairline)]/35 bg-[var(--color-card)] p-3">
            <div className="text-[12px] font-normal text-[var(--color-ink)]">Direct LAN &amp; Relay</div>
            <div className="mt-0.5 text-[11px] font-light text-[var(--color-ink-secondary)]">
              Works on home Wi-Fi or remotely over encrypted relay.
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--color-hairline)]/35 bg-[var(--color-card)] p-3">
            <div className="text-[12px] font-normal text-[var(--color-ink)]">Native APK Only</div>
            <div className="mt-0.5 text-[11px] font-light text-[var(--color-ink-secondary)]">
              Built with Capacitor for Android with camera QR scanning.
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[235px] flex-col gap-3 rounded-[28px] border border-[var(--color-hairline)]/60 bg-[var(--color-card)] p-4 shadow-lg">
        <div className="flex items-center justify-between text-[10.5px] text-[var(--color-ink-tertiary)]">
          <span>GrabBots APK</span>
          <span>com.grabbots.app</span>
        </div>
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--color-hairline)]/35 bg-[var(--color-panel)] p-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-[var(--color-raised)] text-[var(--color-ink)]">
            <QrCode size={34} aria-hidden="true" />
          </div>
          <div className="text-[12px] font-normal text-[var(--color-ink)]">QR Paired · 192.168.1.42</div>
          <div className="text-[10.5px] font-light text-emerald-400">Connected to desktop squad</div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-panel)] px-3 py-2">
          <InteractiveBotAvatar type="bunny" name="Zeus" color="#E5634E" size={24} state="happy" trackPointer />
          <span className="truncate text-[11px] font-light text-[var(--color-ink-secondary)]">
            Morning brief ready on phone
          </span>
        </div>
      </div>
    </div>
  );
}

function MemoryScreenPreview() {
  return (
    <div className="grid min-h-[340px] grid-cols-1 gap-3 rounded-[22px] border border-[var(--color-hairline)]/40 bg-[var(--color-app)] p-4 md:grid-cols-2">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.15em] text-[var(--color-ink-tertiary)]">
            Connected AI Plans
          </span>
          <span className="rounded-full bg-[var(--color-raised)] px-2.5 py-0.5 text-[10.5px] text-[var(--color-ink-secondary)]">
            0% markup
          </span>
        </div>
        {[
          { name: "Claude Pro / Max", model: "claude-sonnet-4", status: "Active", bot: "controller", color: "#377FE6" },
          { name: "ChatGPT / Codex", model: "gpt-5.3-codex", status: "Active", bot: "egg", color: "#14b3b0" },
          { name: "Grok & Gemini", model: "grok-3 · gemini-2.5", status: "Connected", bot: "cat", color: "#8057C8" },
          { name: "Ollama Local", model: "qwen3-coder:32b", status: "Offline-ready", bot: "bull", color: "#009957" },
        ].map((provider) => (
          <div
            key={provider.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-panel)] px-3 py-2"
          >
            <div className="flex items-center gap-2.5">
              <InteractiveBotAvatar type={provider.bot} color={provider.color} size={24} state="idle" trackPointer />
              <div>
                <div className="text-[12px] font-normal text-[var(--color-ink)]">{provider.name}</div>
                <div className="text-[10.5px] font-light text-[var(--color-ink-tertiary)]">{provider.model}</div>
              </div>
            </div>
            <span className="text-[10.5px] text-emerald-400">{provider.status}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--color-hairline)]/40 bg-[var(--color-card)] p-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[var(--color-ink-tertiary)]">
            <CalendarClock size={12} aria-hidden="true" />
            Schedules &amp; Editable Memory
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {[
              { title: "09:00 · Daily Standup Digest", sub: "Summarizes PRs, issues, and overnight builds" },
              { title: "Every 30m · CI Release Watch", sub: "Checks APK & desktop builds and notifies phone" },
              { title: "SOUL.md & Project Memory", sub: "Plain markdown files owned and edited by you" },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-panel)] px-3 py-2.5"
              >
                <div className="text-[12px] font-normal text-[var(--color-ink)]">{item.title}</div>
                <div className="mt-0.5 text-[11px] font-light text-[var(--color-ink-secondary)]">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--color-hairline)]/30 bg-[var(--color-raised)]/50 px-3 py-2 text-[11px] font-light text-[var(--color-ink-secondary)]">
          <Sparkles size={13} aria-hidden="true" />
          All memory and logs stay on your machine — export or edit anytime.
        </div>
      </div>
    </div>
  );
}

export function ProductShowcaseScreens() {
  const [activeTab, setActiveTab] = useState<ScreenId>("squad");
  const current = SCREEN_TABS.find((t) => t.id === activeTab) ?? SCREEN_TABS[0]!;

  return (
    <motion.section
      id="screens"
      className="mt-16 scroll-mt-24 sm:mt-20"
      aria-labelledby="screens-heading"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#141413]/20 bg-white/80 px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[#141413]">
            Product Screens
          </span>
          <h2
            id="screens-heading"
            className="mt-3 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[#141413]"
          >
            Built like a messaging app. Powered like a dev workstation.
          </h2>
        </div>
      </div>

      {/* Screen selector pills */}
      <div
        role="tablist"
        aria-label="GrabBots product screens"
        className="mb-5 flex flex-wrap gap-2"
      >
        {SCREEN_TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-normal transition-all duration-200 active:scale-[0.98] ${
                selected
                  ? "border-[#0A0A0C] bg-[#0A0A0C] text-white shadow-sm"
                  : "border-[#141413]/15 bg-white text-[#141413] hover:border-[#0A0A0C] hover:bg-[#0A0A0C] hover:text-white"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main screen stage card */}
      <motion.div
        style={{
          ["--color-app" as string]: "#0A0A0C",
          ["--color-card" as string]: "#111114",
          ["--color-panel" as string]: "#16161A",
          ["--color-raised" as string]: "#202026",
          ["--color-ink" as string]: "#FFFFFF",
          ["--color-ink-secondary" as string]: "#D4D4D8",
          ["--color-ink-tertiary" as string]: "#9CA3AF",
          ["--color-hairline" as string]: "rgba(255, 255, 255, 0.22)",
          ["--color-border" as string]: "rgba(255, 255, 255, 0.14)",
        }}
        initial={{ opacity: 0, y: 20, scale: 0.99 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[32px] border border-white/10 bg-[#0A0A0C] p-4 text-white shadow-xl sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <span className="text-[11px] font-normal uppercase tracking-[0.16em] text-[var(--color-ink-tertiary)]">
              {current.eyebrow}
            </span>
            <h3 className="mt-0.5 text-[19px] font-normal tracking-tight text-white">
              {current.title}
            </h3>
          </div>
          <p className="max-w-md text-[12.5px] font-light leading-relaxed text-[var(--color-ink-secondary)]">
            {current.summary}
          </p>
        </div>

        {activeTab === "squad" && <SquadScreenPreview />}
        {activeTab === "computer" && <ComputerScreenPreview />}
        {activeTab === "mobile" && <MobileScreenPreview />}
        {activeTab === "memory" && <MemoryScreenPreview />}
      </motion.div>
    </motion.section>
  );
}
