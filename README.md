# GrabBots

**The free, local-first multi-bot AI workspace** — run your own crew of specialized AI agents (**Zeus**, **Kraken**, **Knull**, **Xerxes**) across Windows, Linux, and Android with isolated workspaces, real tools, persistent memory, and zero token markup.

## Core Features

- **Multi-Bot Squad Rooms**: Coordinate specialized agents (**Zeus**, **Kraken**, **Knull**, **Xerxes**) inside shared rooms with `@mentions`, live handoffs, and autonomous scheduled routines.
- **Bring Your Own AI Plans (0% Markup)**: Connect your existing **Claude**, **ChatGPT / Codex**, **Gemini**, **Grok**, **OpenRouter**, or local **Ollama / LM Studio** models directly — no metered cloud token fees.
- **Isolated PC Workspace & Live Browser (CUA)**: Every bot gets its own workspace, shell execution, file diffs, and sandboxed live browser with desktop streaming and human-in-the-loop approval gates.
- **Persistent Editable Memory (`SOUL.md`)**: Agents remember preferences, codebase facts, and past decisions in plain markdown files stored directly on your machine.
- **300+ App Connectors (Composio + MCP)**: Connect Gmail, GitHub, Slack, Notion, Linear, Google Calendar, and custom MCP servers in one click.
- **Headroom Token Optimization**: Built-in stable/volatile prompt prefix caching (`prompt-split`), JMESPath `query_result` shaping, and automatic JSON/whitespace minification keep token spend low.
- **Android Companion APK & QR Pairing**: Pair your phone to your desktop over local Wi-Fi or Cloudflare Relay via QR scan or short-lived pairing code, with live voice calls and push notifications.
- **Edge Security & Bot Protection**: Cloudflare Worker edge blocks automated site-cloners, vulnerability scanners, and backup probes at `grabots.fun`.

## Quick Start

```bash
pnpm install
node scripts/start-grabbots.mjs
```

- **Local Desktop UI**: `http://127.0.0.1:5199/`
- **Public Landing Preview**: `http://127.0.0.1:5199/?web=1`
- **Pairing / Mobile Login**: `http://127.0.0.1:5199/pair`
- **Backend API**: `http://127.0.0.1:8799`

## Releases & Packaging

- **Windows installer (`.exe`)**: `pnpm package:win`
- **Linux installer (`.AppImage` / `.deb`)**: `pnpm package:linux`
- **Android APK (Capacitor)**: `pnpm build:apk` (see [apps/android](apps/android))
- **Prebuilt installers & APK**: [GitHub Releases](https://github.com/GrabbyGrabby/GrabBots/releases)

## Credits & License

- **License**: GrabBots is open-source under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE) for third-party attributions.
- **Built over OpenMausBot**: Core local-first multi-bot architecture and agent tools originate from [OpenMausBot](https://mausbot.com/) (Apache-2.0).
- **Inspired by DuskBot**: Select UI ideas, mobile Capacitor ergonomics, and product flows are credited to [DuskBot](https://dusk.bot/).
