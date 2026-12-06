<div align="center">
  <img src="public/app-icon-192.png" alt="GrabBots EyeTracker Logo" width="84" height="84" />
  <h1>GrabBots</h1>
  <p><strong>The free, local-first multi-bot AI workspace on your own AI.</strong></p>
  <p>
    <a href="https://grabots.fun"><strong>Website (grabots.fun)</strong></a> ·
    <a href="https://github.com/GrabbyGrabby/GrabBots/releases/latest"><strong>Downloads (Windows · Linux · Android APK)</strong></a> ·
    <a href="https://grabots.fun/integrations"><strong>300+ Connectors</strong></a> ·
    <a href="https://grabots.fun/whats-new"><strong>What's New</strong></a> ·
    <a href="https://grabots.fun/license"><strong>License &amp; Credits</strong></a>
  </p>
</div>

---

**GrabBots** gives you a coordinated crew of autonomous AI helpers (**Zeus**, **Kraken**, **Knull**, **Xerxes**) running directly on your own machine — powered by the AI subscriptions, API keys, or local models you already use (**0% token markup**).

## Why GrabBots (`grabots.fun`)

| Capability | Details |
| :--- | :--- |
| **Bring Your Own AI Plans** | Connect **ChatGPT / Codex**, **Claude**, **Gemini**, **Grok**, **Cursor**, **Copilot**, **DeepSeek**, **Kimi**, **Qwen**, **OpenCode**, **OpenRouter**, or local **Ollama & LM Studio** models with **0% token markup**. |
| **Own PC & Sandboxed Browser (CUA)** | Every agent runs inside an isolated workspace with shell access, file diffs, live desktop/browser streaming, and human-in-the-loop approval gates. |
| **Persistent Editable Memory (`SOUL.md`)** | Agents remember preferences, architecture, and past decisions in plain markdown (`SOUL.md`) stored locally on your machine. |
| **Shared Multi-Agent Rooms** | Pull specialized bots (**Zeus** Chief of Staff, **Kraken** Web & Research, **Knull** Systems & Code, **Xerxes** Ops) into one room for `@mentions`, handoffs, and reviews. |
| **300+ App Connectors (Composio + MCP)** | Built-in OAuth integrations for **Gmail, Google Calendar, Slack, Notion, GitHub, Linear, Figma, Stripe**, plus any custom MCP server. |
| **24/7 Autonomous Schedules & Cron** | Schedule morning digests, PR monitors, release checks, and automated routines that answer directly inside your bot threads. |
| **Headroom Token Optimization** | Automatic JSON minification, whitespace boilerplate trimming (`server/mcp-trim.ts`), `query_result` JMESPath shaping, and stable/volatile prompt prefix caching (`prompt-split`). |
| **Native Desktop & Android APK** | Install natively on **Windows (`.exe`)**, **Linux (`.AppImage` / `.deb`)**, and **Android APK** with instant QR pairing over **local Wi-Fi** or **Cloudflare Relay** — never exposed as an open `/app` web endpoint. |

---

## Meet the Default Squad

- **Zeus** — *Chief of Staff*: Coordinates multi-step work and delegates tasks cleanly across the squad.
- **Kraken** — *Web & Research*: Browses, reads documentation, and extracts structured facts.
- **Knull** — *Systems & Code*: Edits files, runs builds and tests, and verifies fixes in its workspace.
- **Xerxes** — *Operations & Strategy*: Automates repeatable workflows, routines, and system checks.

---

## Quick Start (Local Development)

```bash
pnpm install
node scripts/start-grabbots.mjs
```

- **Desktop App UI**: `http://127.0.0.1:5199/`
- **Public Website Preview**: `http://127.0.0.1:5199/?web=1`
- **Mobile QR Pairing**: `http://127.0.0.1:5199/pair`
- **Backend Server API**: `http://127.0.0.1:8799`

---

## Packaging & Releases

Grab prebuilt installers and the signed/debug Android APK from **[grabots.fun](https://grabots.fun)** or **[GitHub Releases](https://github.com/GrabbyGrabby/GrabBots/releases/latest)**, or build locally:

```bash
pnpm package:win    # Windows x64 NSIS installer (.exe)
pnpm package:linux  # Linux .AppImage & .deb
pnpm build:apk      # Android APK via Capacitor (apps/android)
```

---

## Architecture & Security

- **Local-First by Default**: Chats, workspace files, API keys, and memory stay on your hardware.
- **Edge Scraper & Scanner Protection (`worker/index.ts`)**: `grabots.fun` blocks automated site-cloner bots (`CoinCreatorSiteGen`, `sitewatch`, `HTTrack`, `GPTBot`, `CCBot`) and vulnerability scanners (`/wp-login.php`, `.sql`, `.zip`, `.env`) at the Cloudflare Worker edge.
- **Mobile Privacy (`apps/android/capacitor.config.json`)**: Native bridge logging disabled (`loggingBehavior: "none"`) so pairing codes never leak to device logs.

---

## License & Upstream Credits

- **License**: GrabBots is open-source under the **[Apache License, Version 2.0](LICENSE)** (see [NOTICE](NOTICE)).
- **Built on [OpenMausBot](https://mausbot.com/)**: Core local-first workspace runtime, multi-agent orchestration, and tool infrastructure originate from [OpenMausBot](https://github.com/milind-soni/OpenMausBot) (Apache-2.0).
- **Inspired by [DuskBot](https://dusk.bot/)**: Product UX patterns, mobile Capacitor ergonomics, and workflow ideas are credited to [DuskBot](https://github.com/DuskBotAI/duskbot) ([dusk.bot/license](https://dusk.bot/license)).
