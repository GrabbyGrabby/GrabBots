import { useEffect, useRef } from "react";
import { InteractiveBotAvatar } from "@/components/InteractiveBotAvatar";

export interface SquadBotSpec {
  id: string;
  name: string;
  role: string;
  detail: string;
  type: string;
  color: string;
  state: string;
}

export const SQUAD_BOTS: SquadBotSpec[] = [
  {
    id: "xerxes",
    name: "Xerxes",
    role: "Lead Engineer",
    detail: "Edits code in isolated worktrees, runs tests, and ships clean diffs.",
    type: "controller",
    color: "#377FE6",
    state: "working",
  },
  {
    id: "knull",
    name: "Knull",
    role: "Browser & CUA",
    detail: "Drives a live sandboxed browser, inspects pages, and automates flows.",
    type: "cat",
    color: "#8057C8",
    state: "happy",
  },
  {
    id: "zeus",
    name: "Zeus",
    role: "Research & Memory",
    detail: "Synthesizes docs, maintains SOUL.md memory, and prepares briefs.",
    type: "bunny",
    color: "#E5634E",
    state: "idle",
  },
  {
    id: "kraken",
    name: "Kraken",
    role: "Release & APK Ops",
    detail: "Monitors CI workflows, Android APK builds, and desktop releases.",
    type: "egg",
    color: "#14b3b0",
    state: "happy",
  },
  {
    id: "nova",
    name: "Nova",
    role: "Cron Automations",
    detail: "Runs scheduled checks, morning digests, and webhook triggers.",
    type: "bull",
    color: "#009957",
    state: "idle",
  },
  {
    id: "echo",
    name: "Echo",
    role: "Phone Relay",
    detail: "Streams live replies and approvals straight to your Android APK.",
    type: "cow",
    color: "#ff6a1a",
    state: "happy",
  },
];

/**
 * Floating scroll-reactive bot avatar strip that translates avatars smoothly
 * via direct DOM transforms (zero React re-renders on scroll).
 */
export function FloatingScrollBotRail({
  scrollContainerRef,
}: {
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const rail = railRef.current;
    if (!container || !rail) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const nodes = Array.from(rail.querySelectorAll<HTMLElement>("[data-scroll-bot]"));
    let raf = 0;

    const update = () => {
      raf = 0;
      const maxScroll = Math.max(1, container.scrollHeight - container.clientHeight);
      const progress = Math.min(1, Math.max(0, container.scrollTop / maxScroll));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${Math.max(0.08, progress)})`;
      }

      if (reduced) return;

      const activeIdx = Math.min(nodes.length - 1, Math.floor(progress * nodes.length));
      nodes.forEach((el, idx) => {
        const wave = Math.sin(progress * Math.PI * 2 + idx * 0.9) * 5;
        const isActive = idx === activeIdx;
        const scale = isActive ? 1.18 : 0.92;
        el.style.transform = `translate3d(${wave.toFixed(1)}px, 0, 0) scale(${scale})`;
        el.style.opacity = isActive ? "1" : "0.62";
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    container.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      container.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [scrollContainerRef]);

  return (
    <aside
      ref={railRef}
      aria-label="Scroll-reactive bot squad"
      className="pointer-events-none fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-2.5 rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-panel)]/85 px-2 py-3 shadow-lg backdrop-blur-md xl:flex"
    >
      <div className="relative h-14 w-0.5 overflow-hidden rounded-full bg-[var(--color-hairline)]/30">
        <div
          ref={progressBarRef}
          className="h-full w-full origin-top rounded-full bg-[var(--color-ink)] transition-transform duration-75"
        />
      </div>

      {SQUAD_BOTS.map((bot) => (
        <a
          key={bot.id}
          href="#squad"
          data-scroll-bot=""
          title={`${bot.name} · ${bot.role}`}
          className="pointer-events-auto rounded-full p-0.5 transition-opacity duration-150 will-change-transform"
        >
          <InteractiveBotAvatar
            type={bot.type}
            name={bot.name}
            color={bot.color}
            size={30}
            state={bot.state}
            trackPointer
          />
        </a>
      ))}
    </aside>
  );
}

/**
 * Full squad section where bot avatar cards respond smoothly to scroll depth.
 */
export function ScrollBotSquadSection({
  scrollContainerRef,
}: {
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const grid = gridRef.current;
    if (!container || !grid) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-squad-card]"));
    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight || 800;
      cards.forEach((card, idx) => {
        const rect = card.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
        const clamped = Math.max(-1, Math.min(1, centerOffset));
        const shiftY = clamped * (idx % 2 === 0 ? -8 : 8);
        const avatar = card.querySelector<HTMLElement>("[data-squad-avatar]");
        if (avatar) {
          avatar.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) rotate(${(clamped * (idx % 2 === 0 ? -4 : 4)).toFixed(1)}deg)`;
        }
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      container.removeEventListener("scroll", onScroll);
    };
  }, [scrollContainerRef]);

  return (
    <section id="squad" className="mt-16 scroll-mt-24 sm:mt-20" aria-labelledby="squad-heading">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full border border-[var(--color-hairline)]/40 bg-[var(--color-raised)]/60 px-3 py-1 text-[10.5px] font-normal uppercase tracking-[0.18em] text-[var(--color-ink-secondary)]">
            AI Contacts · Open Bot Avatars
          </span>
          <h2
            id="squad-heading"
            className="mt-3 text-[clamp(26px,4vw,42px)] font-light tracking-[-0.03em] text-[var(--color-ink)]"
          >
            A team of bots, not a single blank prompt box.
          </h2>
        </div>
        <p className="max-w-sm text-[13px] font-light text-[var(--color-ink-secondary)]">
          Each bot keeps its own personality, instructions, tools, and persistent memory.
        </p>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SQUAD_BOTS.map((bot) => (
          <article
            key={bot.id}
            data-squad-card=""
            style={{
              ["--color-app" as string]: "#0A0A0C",
              ["--color-card" as string]: "#111114",
              ["--color-panel" as string]: "#16161A",
              ["--color-raised" as string]: "#202026",
              ["--color-ink" as string]: "#F0E7D5",
              ["--color-ink-secondary" as string]: "#C5BFA8",
              ["--color-ink-tertiary" as string]: "#8D8778",
              ["--color-hairline" as string]: "rgba(240, 231, 213, 0.24)",
            }}
            className="group flex items-start gap-4 rounded-[28px] border border-white/10 bg-[#0A0A0C] p-5 text-[#F0E7D5] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
          >
            <div
              data-squad-avatar=""
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--color-hairline)]/35 bg-[var(--color-panel)] transition-transform duration-150 will-change-transform"
            >
              <InteractiveBotAvatar
                type={bot.type}
                name={bot.name}
                color={bot.color}
                size={42}
                state={bot.state}
                trackPointer
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-normal tracking-tight text-[var(--color-ink)]">{bot.name}</h3>
                <span className="rounded-full bg-[var(--color-raised)] px-2.5 py-0.5 text-[10.5px] font-normal text-[var(--color-ink-secondary)]">
                  {bot.role}
                </span>
              </div>
              <p className="mt-1.5 text-[13px] font-light leading-relaxed text-[var(--color-ink-secondary)]">
                {bot.detail}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
