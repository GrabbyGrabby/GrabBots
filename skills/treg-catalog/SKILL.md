---
name: treg-catalog
description: Discover, price-check, and call task-oriented external APIs through GrabBots' existing treg integration (research_search, research_endpoint, research_call) without duplicating keys.
---

# Treg Task-First Tool Catalog

Ask for the job, not the vendor. GrabBots routes `research_search`, `research_endpoint`, and `research_call` through treg (`treg.to`).

## Workflow
1. Search by capability first using `research_search` (for example: `"find a work email"`, `"backlinks for a domain"`, `"app store reviews"`).
2. Prefer routed endpoints (`treg.<capability>`, such as `treg.web.search` or `treg.web.extract`) unless a specific vendor is required.
3. Call `research_endpoint` to inspect exact parameters, `strictQuery` constraints, example payload, and estimated per-call cost before spending.
4. Send declared fields only, with exact types and whole-number limits, to avoid `400 catalog_parameter_invalid`.
5. Call `research_call` and report the returned `cost` line alongside results when present.

## Credential Ladder
- Team/user connected tool key beats treg's relay so calls you already pay for are not double-billed.
- If a call returns `off`, `noKey`, or `402` balance exhaustion, report the exact reason and suggest adding a personal treg key in Settings -> AI -> Other services. Never silently work around a disabled service.
