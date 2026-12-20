---
name: cloudflare-coworkers
description: Architecture and security patterns for isolated per-bot Cloudflare Workers, Durable Objects, Browser Run takeover logins, and commit-pinned skill installs.
---

# Cloudflare Coworkers Bot Patterns

Patterns for running AI teammates safely with isolated per-bot state, browser takeover, and user-approved skill installs:

## Isolation Model
- **One hub per user** owns bot list, shared app connections, shared memory, installed skills, and push subscriptions.
- **One Durable Object per bot** owns its own SQLite state, threads, memory, rules, routines, files, browser session, and secret references.
- **Sign in once on the hub;** bots call connected apps without ever receiving raw provider credentials.

## Safe Autonomy Rules
- **Per-action policy:** `allow`, `ask_first`, or `block` per capability (`edit_files`, `run_commands`, `read_web`, `drive_browser`, `use_connected_apps`, `message_bots`, `schedule_routines`).
- **Background turns stay read-only** for connected apps unless explicitly scoped otherwise.
- **Browser takeover:** pause and hand the live browser view to the user for sign-in, CAPTCHA, or payment; resume only after they confirm done.
- **Loop guard & timeouts:** stop repeated identical calls; expire unanswered approvals cleanly with reminders.

## Safe Skill Installation
- Never execute install commands or scripts automatically on install.
- Only the human user confirms skill installs, pinned to the exact commit SHA or `/.well-known/agent-skills/index.json` digest they reviewed.
- If a skill changes between review and confirm, abort the install.
