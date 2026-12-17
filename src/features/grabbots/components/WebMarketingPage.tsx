import { useEffect } from "react";
import { ArrowLeft, ArrowUpRight, CheckCircle2, ExternalLink } from "lucide-react";
import { EyeTracker } from "@/components/EyeTracker";
import { WebDirectoryFooter } from "./WebDirectoryFooter";

export interface EditorialSection {
  tag: string;
  title: string;
  body: string;
  bullets?: string[];
  link?: { label: string; href: string; external?: boolean };
}

export interface MarketingPageSpec {
  eyebrow: string;
  title: string;
  subtitle: string;
  sections: EditorialSection[];
}

export const MARKETING_PAGES: Record<string, MarketingPageSpec> = {
  "/whats-new": {
    eyebrow: "What's New",
    title: "Latest releases, fixes & upgrades.",
    subtitle: "Everything shipped across Windows, Linux, Android APK, and the local-first server.",
    sections: [
      {
        tag: "v0.1.195",
        title: "Android APK & QR Pairing Polish",
        body: "Centered white EyeTracker splash screen, scrollable QR pairing screen with FuzzyCritter footer, and reliable companion connection.",
        bullets: [
          "No stretched launch logo on portrait & landscape phones",
          "Smooth keyboard focus on link & pairing code fields",
        ],
      },
      {
        tag: "Branding",
        title: "EyeTracker Identity Across All OS",
        body: "Consistent EyeTracker icon across Windows .exe, Linux AppImage/.deb, Android APK, and web.",
        bullets: [
          "Windows Explorer installer + taskbar icon",
          "Android adaptive & round launcher icons",
        ],
      },
      {
        tag: "Composio + Relay",
        title: "300+ Connectors & Relay Worker",
        body: "Native OAuth support for Gmail, GitHub, Slack, Notion, and Cloudflare Workers control-plane routing.",
        link: { label: "Explore connectors", href: "/integrations" },
      },
      {
        tag: "Headroom",
        title: "Lower Token Spend by Default",
        body: "Automatic JSON minification and boilerplate trimming keep tool outputs compact without losing structured fields.",
      },
    ],
  },
  "/contact": {
    eyebrow: "Contact",
    title: "Built in the open — reach us anytime.",
    subtitle: "Report bugs, request integrations, or collaborate on local-first AI tooling.",
    sections: [
      {
        tag: "Support",
        title: "Developer & User Support",
        body: "For support, GitHub integration inquiries, or security reports, email us directly.",
        link: {
          label: "grx66y@gmail.com",
          href: "mailto:grx66y@gmail.com",
          external: true,
        },
      },
      {
        tag: "GitHub",
        title: "GitHub API Integration & Source",
        body: "GrabBots integrates with the GitHub REST and GraphQL APIs for pull requests, issues, and CI workflows.",
        link: {
          label: "github.com/GrabbyGrabby/GrabBots",
          href: "https://github.com/GrabbyGrabby/GrabBots",
          external: true,
        },
      },
      {
        tag: "Desktop App",
        title: "Mobile Pairing & Sign In",
        body: "Account sign-in and remote relay setup happen directly inside the Windows or Linux desktop app.",
        link: { label: "Download desktop app", href: "/download" },
      },
    ],
  },
  "/terms": {
    eyebrow: "Legal",
    title: "Terms of Use.",
    subtitle: "Clear, plain-English terms for running the GrabBots software.",
    sections: [
      {
        tag: "Open Source",
        title: "As-Is Software",
        body: "GrabBots is provided under the Apache License 2.0 on an AS-IS basis, without warranties of any kind.",
        bullets: [
          "You control the model keys, local commands, and connectors you enable",
          "No lock-in or mandatory cloud subscription",
        ],
      },
      {
        tag: "Responsibility",
        title: "Respect Connected Services",
        body: "When using third-party AI APIs or connectors, follow each provider's usage policies and rate limits.",
      },
    ],
  },
  "/privacy": {
    eyebrow: "Legal",
    title: "Privacy Policy.",
    subtitle: "Local-first by design — your keys, files, and chats stay on your own machine.",
    sections: [
      {
        tag: "Local Storage",
        title: "Zero Chat Telemetry",
        body: "Conversations, SOUL.md memory files, and workspace credentials stay locally on your computer and paired phone.",
        bullets: [
          "No third-party ad trackers on grabots.fun",
          "Direct LAN Wi-Fi pairing never touches external servers",
        ],
      },
      {
        tag: "Providers",
        title: "Direct to Your Chosen AI",
        body: "Prompts go directly from your machine to the AI provider or local Ollama model you configure.",
      },
    ],
  },
  "/license": {
    eyebrow: "Legal & Credits",
    title: "Open-source license & upstream credits.",
    subtitle: "GrabBots builds on the shoulders of OpenMausBot and draws inspiration from DuskBot.",
    sections: [
      {
        tag: "Apache-2.0",
        title: "GrabBots License",
        body: "GrabBots is open-source under the Apache License, Version 2.0. Free to use, inspect, modify, and self-host.",
        bullets: [
          "SPDX: Apache-2.0",
          "Source: github.com/GrabbyGrabby/GrabBots",
        ],
      },
      {
        tag: "Upstream Credit",
        title: "Built Over OpenMausBot",
        body: "Core multi-bot runtime, local workspace isolation, and computer control architecture originate from OpenMausBot (Apache-2.0).",
        link: {
          label: "Visit mausbot.com",
          href: "https://mausbot.com/",
          external: true,
        },
      },
      {
        tag: "Credit · Inspiration",
        title: "Inspired by DuskBot",
        body: "Feature ideas and multi-bot UX inspiration credited to DuskBot. Commercial use of DuskBot-exclusive code requires a DuskBot license.",
        link: {
          label: "Visit dusk.bot",
          href: "https://dusk.bot/",
          external: true,
        },
      },
    ],
  },
};

export function WebMarketingPage({
  path,
  onNavigate,
}: {
  path: string;
  onNavigate: (path: string) => void;
}) {
  const spec = MARKETING_PAGES[path] ?? MARKETING_PAGES["/whats-new"];

  useEffect(() => {
    document.title = `${spec.eyebrow === "Legal & Credits" ? "License & Credits" : spec.title.replace(/\.$/, "")} — GrabBots`;
    return () => {
      document.title = "GrabBots — Free Local-First AI Bot Team on Your Own AI";
    };
  }, [spec]);

  return (
    <div
      style={{
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className="flex h-full w-full flex-col overflow-y-auto overflow-x-hidden bg-[#F0E7D5] text-[#141413]"
    >
      {/* ── Header matching DuskDownloadPage ────────────────────────────── */}
      <header className="mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("/");
          }}
          className="flex shrink-0 items-center gap-2.5 text-[15px] font-medium tracking-tight text-[#141413] no-underline"
        >
          <EyeTracker size={26} shape="Cube" eyes="Slant" idle />
          <span>GrabBots</span>
        </a>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/");
            }}
            className="rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
          >
            download
          </a>
          <a
            href="/integrations"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/integrations");
            }}
            className="hidden rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:inline-block"
          >
            connectors
          </a>
          <a
            href="/whats-new"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/whats-new");
            }}
            className="rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
          >
            what&apos;s new
          </a>
          <a
            href="/license"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/license");
            }}
            className="hidden rounded-full px-3 py-1.5 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white sm:inline-block"
          >
            license
          </a>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/");
            }}
            className="ml-1 rounded-full bg-[#0A0A0C] px-4 py-2 text-[13px] font-normal text-white no-underline transition-colors hover:bg-white hover:text-[#141413]"
          >
            get apps
          </a>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 shrink-0 px-5 pb-24 pt-6 sm:px-8 sm:pt-10">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="mb-10 inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-1.5 text-[13px] font-normal text-[#141413] transition-colors hover:bg-[#0A0A0C] hover:text-white"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>back</span>
        </button>

        <div className="mb-12">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[#4A463F]">
            {spec.eyebrow}
          </p>
          <h1 className="mt-2 text-[clamp(30px,5vw,48px)] font-light leading-[1.08] tracking-[-0.03em] text-[#141413]">
            {spec.title}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] font-light leading-relaxed text-[#4A463F]">
            {spec.subtitle}
          </p>
        </div>

        <div className="divide-y divide-black/10 border-t border-black/10">
          {spec.sections.map((sec) => (
            <section key={sec.title} className="py-8">
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#756F64]">
                {sec.tag}
              </div>
              <h2 className="mt-2 text-[22px] font-normal tracking-[-0.02em] text-[#141413]">
                {sec.title}
              </h2>
              <p className="mt-2 text-[15px] font-light leading-relaxed text-[#4A463F]">
                {sec.body}
              </p>

              {sec.bullets && (
                <ul className="mt-4 space-y-2">
                  {sec.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-[14px] font-light text-[#141413]">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#141413]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              {sec.link && (
                <div className="mt-5">
                  {sec.link.external ? (
                    <a
                      href={sec.link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0C] px-4 py-2 text-[13px] font-normal text-white no-underline transition-opacity hover:opacity-85"
                    >
                      <span>{sec.link.label}</span>
                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <a
                      href={sec.link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(sec.link!.href);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0C] px-4 py-2 text-[13px] font-normal text-white no-underline transition-opacity hover:opacity-85"
                    >
                      <span>{sec.link.label}</span>
                      <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      </main>

      <WebDirectoryFooter onNavigate={onNavigate} />
    </div>
  );
}
