---
name: anti-slop
description: Rejects low-evidence TypeScript and JavaScript patterns — no chained assertions, no silent catch blocks, no unvalidated external payloads.
---

# Anti-Slop Engineering Discipline

- Validate external JSON, HTTP headers, and RPC responses at the boundary before trusting fields.
- Never chain `as unknown as T` assertions or swallow errors silently in `catch {}`.
- Prefer single-pass transforms over `.filter().map()` chains on hot paths.
- Name options objects explicitly and verify every change against `oxlint` and `tsc`.
