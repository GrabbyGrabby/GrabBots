import { useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, Search } from "lucide-react";

import { EyeTracker } from "@/components/EyeTracker";
import LazyFuzzyCritterFooter from "@/components/ui/LazyFuzzyCritterFooter";
import {
  CalendarBrandIcon,
  FigmaBrandIcon,
  GitHubBrandIcon,
  GmailBrandIcon,
  LinearBrandIcon,
  NotionBrandIcon,
  SlackBrandIcon,
  StripeBrandIcon,
} from "./BrandMarks";

gsap.registerPlugin(ScrollTrigger);

type Category =
  | "All"
  | "Communication"
  | "Engineering"
  | "Productivity"
  | "Design & Media"
  | "CRM & Finance"
  | "Cloud & Data";

interface IntegrationApp {
  name: string;
  domain: string;
  category: Exclude<Category, "All">;
  summary: string;
  customIcon?: React.ReactNode;
}

const CATEGORIES: Category[] = [
  "All",
  "Communication",
  "Engineering",
  "Productivity",
  "Design & Media",
  "CRM & Finance",
  "Cloud & Data",
];

const INTEGRATIONS: IntegrationApp[] = [
  { name: "Gmail", domain: "mail.google.com", category: "Communication", summary: "Read, triage, draft, and reply to threads automatically.", customIcon: <GmailBrandIcon size={24} /> },
  { name: "Google Calendar", domain: "calendar.google.com", category: "Productivity", summary: "Schedule meetings, resolve conflicts, and send daily briefs.", customIcon: <CalendarBrandIcon size={24} /> },
  { name: "Slack", domain: "slack.com", category: "Communication", summary: "Monitor channels, summarize threads, and post team updates.", customIcon: <SlackBrandIcon size={24} /> },
  { name: "Notion", domain: "notion.so", category: "Productivity", summary: "Query databases, update pages, and maintain living docs.", customIcon: <NotionBrandIcon size={24} /> },
  { name: "GitHub", domain: "github.com", category: "Engineering", summary: "Review pull requests, triage issues, and inspect CI runs.", customIcon: <GitHubBrandIcon size={24} /> },
  { name: "Linear", domain: "linear.app", category: "Engineering", summary: "Create issues, sync sprint status, and link code changes.", customIcon: <LinearBrandIcon size={24} /> },
  { name: "Figma", domain: "figma.com", category: "Design & Media", summary: "Inspect design tokens, frames, and export component specs.", customIcon: <FigmaBrandIcon size={24} /> },
  { name: "Stripe", domain: "stripe.com", category: "CRM & Finance", summary: "Check invoices, subscriptions, payouts, and customer records.", customIcon: <StripeBrandIcon size={24} /> },
  { name: "Discord", domain: "discord.com", category: "Communication", summary: "Moderate servers, answer questions, and post release notes." },
  { name: "Microsoft Teams", domain: "teams.microsoft.com", category: "Communication", summary: "Join channel workflows and share meeting action items." },
  { name: "Outlook", domain: "outlook.com", category: "Communication", summary: "Manage Microsoft 365 inbox rules, drafts, and invites." },
  { name: "WhatsApp Business", domain: "whatsapp.com", category: "Communication", summary: "Route customer updates and notifications securely." },
  { name: "Telegram", domain: "telegram.org", category: "Communication", summary: "Send alerts, summaries, and interactive approvals." },
  { name: "Twilio", domain: "twilio.com", category: "Communication", summary: "Trigger SMS alerts and voice call workflows." },
  { name: "SendGrid", domain: "sendgrid.com", category: "Communication", summary: "Send transactional emails and check delivery metrics." },
  { name: "Resend", domain: "resend.com", category: "Communication", summary: "Dispatch developer emails and inspect webhook logs." },
  { name: "GitLab", domain: "gitlab.com", category: "Engineering", summary: "Manage merge requests, pipelines, and repository issues." },
  { name: "Bitbucket", domain: "bitbucket.org", category: "Engineering", summary: "Inspect pull requests and trigger build checks." },
  { name: "Jira", domain: "atlassian.com", category: "Engineering", summary: "Move tickets across sprints, log work, and update epics." },
  { name: "Confluence", domain: "atlassian.com", category: "Productivity", summary: "Draft RFCs, search internal wikis, and link specs." },
  { name: "Sentry", domain: "sentry.io", category: "Engineering", summary: "Triage stack traces, regressions, and release alerts." },
  { name: "PagerDuty", domain: "pagerduty.com", category: "Engineering", summary: "Acknowledge incidents and summarize on-call handoffs." },
  { name: "Datadog", domain: "datadoghq.com", category: "Engineering", summary: "Query logs, latency spikes, and monitor dashboards." },
  { name: "Vercel", domain: "vercel.com", category: "Cloud & Data", summary: "Inspect preview deployments, logs, and environment variables." },
  { name: "Cloudflare", domain: "cloudflare.com", category: "Cloud & Data", summary: "Manage Workers, D1 databases, KV, DNS, and cache purges." },
  { name: "Supabase", domain: "supabase.com", category: "Cloud & Data", summary: "Run read-only SQL diagnostics, auth checks, and edge logs." },
  { name: "AWS", domain: "aws.amazon.com", category: "Cloud & Data", summary: "Inspect S3 buckets, CloudWatch metrics, and Lambda logs." },
  { name: "Google Cloud", domain: "cloud.google.com", category: "Cloud & Data", summary: "Monitor builds, buckets, and Cloud Run services." },
  { name: "Docker Hub", domain: "hub.docker.com", category: "Engineering", summary: "Track container image tags and automated builds." },
  { name: "Postman", domain: "postman.com", category: "Engineering", summary: "Run API collections and verify endpoint schemas." },
  { name: "Google Drive", domain: "drive.google.com", category: "Productivity", summary: "Search folders, organize files, and summarize PDFs." },
  { name: "Google Docs", domain: "docs.google.com", category: "Productivity", summary: "Draft proposals, edit sections, and extract action items." },
  { name: "Google Sheets", domain: "sheets.google.com", category: "Productivity", summary: "Read rows, append records, and summarize metrics." },
  { name: "Dropbox", domain: "dropbox.com", category: "Productivity", summary: "Sync shared folders and locate project assets." },
  { name: "Box", domain: "box.com", category: "Productivity", summary: "Manage enterprise documents and folder permissions." },
  { name: "Airtable", domain: "airtable.com", category: "Productivity", summary: "Query bases, update records, and automate pipelines." },
  { name: "Coda", domain: "coda.io", category: "Productivity", summary: "Update interactive tables and project trackers." },
  { name: "Asana", domain: "asana.com", category: "Productivity", summary: "Assign tasks, track milestones, and summarize projects." },
  { name: "Trello", domain: "trello.com", category: "Productivity", summary: "Move cards across boards and sync checklists." },
  { name: "ClickUp", domain: "clickup.com", category: "Productivity", summary: "Manage lists, time logs, and sprint tasks." },
  { name: "Monday.com", domain: "monday.com", category: "Productivity", summary: "Update board items and track team status." },
  { name: "Todoist", domain: "todoist.com", category: "Productivity", summary: "Capture personal tasks and daily reminders." },
  { name: "Obsidian", domain: "obsidian.md", category: "Productivity", summary: "Index local markdown vaults and cross-link notes." },
  { name: "HubSpot", domain: "hubspot.com", category: "CRM & Finance", summary: "Update contacts, deals, and follow-up sequences." },
  { name: "Salesforce", domain: "salesforce.com", category: "CRM & Finance", summary: "Log opportunities, notes, and pipeline changes." },
  { name: "Pipedrive", domain: "pipedrive.com", category: "CRM & Finance", summary: "Advance deal stages and log call summaries." },
  { name: "Zendesk", domain: "zendesk.com", category: "CRM & Finance", summary: "Draft support replies and tag urgent tickets." },
  { name: "Intercom", domain: "intercom.com", category: "CRM & Finance", summary: "Triage customer conversations and search help articles." },
  { name: "Shopify", domain: "shopify.com", category: "CRM & Finance", summary: "Inspect orders, inventory levels, and fulfillment status." },
  { name: "QuickBooks", domain: "quickbooks.intuit.com", category: "CRM & Finance", summary: "Reconcile expenses, invoices, and monthly summaries." },
  { name: "Xero", domain: "xero.com", category: "CRM & Finance", summary: "Track ledger entries and invoice status." },
  { name: "DocuSign", domain: "docusign.com", category: "CRM & Finance", summary: "Monitor signature envelopes and contract status." },
  { name: "Canva", domain: "canva.com", category: "Design & Media", summary: "Search brand assets and export design previews." },
  { name: "Loom", domain: "loom.com", category: "Design & Media", summary: "Pull video transcripts and summarize walkthroughs." },
  { name: "YouTube", domain: "youtube.com", category: "Design & Media", summary: "Fetch transcripts, channel stats, and comment digests." },
  { name: "Spotify", domain: "spotify.com", category: "Design & Media", summary: "Manage playlists and playback context." },
  { name: "X / Twitter", domain: "x.com", category: "Communication", summary: "Monitor mentions, bookmarks, and draft threads." },
  { name: "LinkedIn", domain: "linkedin.com", category: "Communication", summary: "Prepare posts and research company updates." },
  { name: "Snowflake", domain: "snowflake.com", category: "Cloud & Data", summary: "Run analytical queries and summarize warehouse tables." },
  { name: "PostgreSQL", domain: "postgresql.org", category: "Cloud & Data", summary: "Inspect schemas and run safe read-only queries." },
  { name: "MongoDB", domain: "mongodb.com", category: "Cloud & Data", summary: "Query collections and inspect index health." },
  { name: "Calendly", domain: "calendly.com", category: "Productivity", summary: "Check upcoming bookings and availability links." },
  { name: "Zoom", domain: "zoom.us", category: "Communication", summary: "Create meeting links and pull call transcripts." },
  { name: "1Password", domain: "1password.com", category: "Cloud & Data", summary: "Inject scoped runtime secrets safely without leaking keys." },
];

function AppTileIcon({ app }: { app: IntegrationApp }) {
  const [failed, setFailed] = useState(false);
  if (app.customIcon) {
    return (
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-xs">
        {app.customIcon}
      </span>
    );
  }
  if (!failed) {
    return (
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-xs">
        <img
          src={`https://www.google.com/s2/favicons?domain=${app.domain}&sz=64`}
          alt=""
          loading="lazy"
          className="size-6 rounded-md object-contain"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[15px] font-medium text-[#141413] shadow-xs">
      {app.name.slice(0, 1)}
    </span>
  );
}

export function IntegrationsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollContentRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTEGRATIONS.filter((item) => {
      const catOk = category === "All" || item.category === category;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [query, category]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const content = scrollContentRef.current;
    if (!container || !content) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lenis = new Lenis({
      wrapper: container,
      content,
      duration: 1.05,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const grid = gridRef.current;
    if (!container || !grid) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-int-card]",
        { y: 24, opacity: 0, scale: 0.98 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.45,
          ease: "power3.out",
          stagger: 0.025,
          clearProps: "transform",
        },
      );
    }, grid);

    return () => ctx.revert();
  }, [category, query]);

  return (
    <div
      ref={scrollContainerRef}
      style={{
        ["--color-app" as string]: "#F0E7D5",
        ["--color-background" as string]: "#F0E7D5",
        ["--color-card" as string]: "#FFFFFF",
        ["--color-panel" as string]: "#FFFFFF",
        ["--color-ink" as string]: "#141413",
        ["--color-foreground" as string]: "#141413",
        ["--color-ink-secondary" as string]: "#4A463F",
        ["--color-muted-foreground" as string]: "#4A463F",
        ["--color-hairline" as string]: "rgba(20, 20, 19, 0.22)",
        ["--color-border" as string]: "rgba(20, 20, 19, 0.16)",
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className="relative h-full w-full overflow-y-auto overflow-x-hidden bg-[#F0E7D5] text-[#141413]"
    >
      <div ref={scrollContentRef}>
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <a
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-[15px] font-medium tracking-tight text-[#141413] no-underline"
          >
            <EyeTracker size={26} shape="Cube" eyes="Slant" idle />
            <span>GrabBots</span>
          </a>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#141413]/15 bg-white px-4 py-2 text-[13px] font-normal text-[#141413] no-underline transition-colors hover:bg-[#0A0A0C] hover:text-white"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              back home
            </a>
            <a
              href="/#downloads"
              className="rounded-full bg-[#0A0A0C] px-4 py-2 text-[13px] font-normal text-white no-underline transition-colors hover:bg-white hover:text-[#141413]"
            >
              download
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-4 sm:px-8 sm:pt-8">
          <section className="text-center">
            <p className="text-[13px] font-medium text-[#141413]">
              {INTEGRATIONS.length}+ Built-in &amp; MCP Connectors
            </p>
            <h1 className="mx-auto mt-3 max-w-3xl text-[clamp(32px,5.5vw,60px)] font-light leading-[1.06] tracking-[-0.035em] text-[#141413]">
              Connect AI helpers to the apps you use.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[15px] font-light leading-relaxed text-[#4A463F]">
              Plug into email, calendars, code hosts, issue trackers, docs, billing, and cloud tools via OAuth, Composio,
              and local MCP servers — or let GrabBots operate any web app directly in its own browser.
            </p>

            {/* Search bar */}
            <div className="mx-auto mt-7 max-w-md">
              <label htmlFor="integrations-search" className="sr-only">
                Search integrations
              </label>
              <div className="flex items-center gap-2.5 rounded-full border border-[#141413]/15 bg-white px-4 py-2.5 shadow-sm focus-within:border-[#0A0A0C]">
                <Search size={16} className="shrink-0 text-[#756F64]" aria-hidden="true" />
                <input
                  id="integrations-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 60+ apps (Gmail, Slack, GitHub, Figma...)"
                  className="w-full bg-transparent text-[13.5px] font-normal text-[#141413] outline-none placeholder:text-[#756F64]"
                />
              </div>
            </div>

            {/* Category filter pills */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {CATEGORIES.map((cat) => {
                const active = cat === category;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`cursor-pointer rounded-full border px-4 py-1.5 text-[12.5px] font-normal transition-colors duration-200 active:scale-[0.98] ${
                      active
                        ? "border-[#0A0A0C] bg-[#0A0A0C] text-white"
                        : "border-[#141413]/15 bg-white text-[#141413] hover:border-[#0A0A0C] hover:bg-[#0A0A0C] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </section>

          <div
            ref={gridRef}
            className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((app) => (
              <article
                key={app.name}
                data-int-card=""
                className="flex items-start gap-4 rounded-[26px] border border-white/10 bg-[#0A0A0C] p-5 text-white shadow-md transition-transform duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <AppTileIcon app={app} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate text-[16px] font-normal tracking-tight text-white">
                      {app.name}
                    </h2>
                    <span className="shrink-0 rounded-full bg-[#1A1A20] px-2.5 py-0.5 text-[10.5px] font-normal text-[#D4D4D8]">
                      {app.category}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] font-light leading-relaxed text-[#D4D4D8]">
                    {app.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {filtered.length === 0 && (
            <p className="mt-12 text-center text-[14px] text-[#4A463F]">
              No matching connector found. GrabBots also connects to any site via its built-in browser and custom MCP servers.
            </p>
          )}
        </main>

        <LazyFuzzyCritterFooter
          wordmark="GrabBots"
          name="GrabBots"
          tagline="The free Grok Bot alternative — 60+ connectors on Windows, Linux, and Android APK."
          copyright="© 2026 GrabBots Contributors"
          columns={[
            {
              title: "Product",
              links: [
                { label: "Home", href: "/" },
                { label: "Features", href: "/#features" },
                { label: "Product Screens", href: "/#screens" },
              ],
            },
            {
              title: "Platforms",
              links: [
                { label: "Windows (.exe)", href: "/#downloads" },
                { label: "Linux (.AppImage / .deb)", href: "/#downloads" },
                { label: "Android APK", href: "/#downloads" },
              ],
            },
            {
              title: "Open Source",
              links: [
                { label: "GitHub", href: "https://github.com/GrabbyGrabby/GrabBots" },
                { label: "Releases", href: "https://github.com/GrabbyGrabby/GrabBots/releases" },
              ],
            },
          ]}
        />
      </div>
    </div>
  );
}
