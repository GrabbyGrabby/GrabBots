---
name: lighthouse-100
description: Drive Lighthouse Performance to 100 on mobile and desktop (3-run median) with a Playwright visual design lock, PERF.md log, and zero visible changes.
---

# Lighthouse Performance 100 (Zero Visual Change)

Goal: median Lighthouse Performance score of **100** on both mobile and desktop (3 runs against a production build or deployed URL) without altering how the site looks or works, and without dropping Accessibility, Best Practices, or SEO scores.

## 1. Establish Baseline Before Editing
1. Run one full Lighthouse report (all categories) and a 3-run median script (`lh.sh`) for both `mobile` and `desktop`; record baselines at the top of `PERF.md`.
2. Record Playwright full-page screenshots (`design-lock.spec.ts`) at `390x844` and `1440x900` with `animations: 'disabled'` and `maxDiffPixelRatio: 0.001`.
3. Re-run the design lock unchanged to confirm determinism. Mask only genuinely non-deterministic elements (live clock, video, rotating carousel), document each mask, and commit the baseline. Do not update, loosen, or delete it afterward.

## 2. Read Exact Stack Guidance
Identify the framework and host versions from the lockfile/config and log applicable official performance guidance in `PERF.md`. Prefer built-in framework options over hand-written hacks. Major-version upgrades require user approval.

## 3. Single-Fix Loop
1. Inspect the highest-savings failing audit in `.lh/mobile-1.json` (sorted by `LCP + FCP + TBT`).
2. Apply **one** fix and rebuild.
3. Run `design-lock.spec.ts` and test critical interactions. If either fails, fix or revert immediately.
4. Re-run 3-run mobile and desktop medians. Keep and commit (`perf: <fix> (mobile A->B)`) only when the median or targeted metric clearly improved with no regressions; otherwise revert. Log every attempt in `PERF.md`.
5. After three failed attempts in a row, stop guessing: capture a trace, inspect `lcp-phases-insight`, re-read docs, and change strategy.

## 4. Strict Constraints
- Keep identical fonts (self-host, subset, preload with metric overrides), colors, spacing, copy, images, animations, and behavior.
- Recompress images to AVIF/WebP only at matching displayed size and quality passing the lock.
- No user-agent sniffing and no withholding content from Lighthouse.
- Never defer analytics or consent scripts without explicit user approval.

## 5. Verification & Closeout
- Confirm both local medians are 100, design lock is green, and other categories did not drop.
- For deployed sites, query PageSpeed Insights (`strategy=mobile` and `strategy=desktop`) and explain any gap vs local runs.
- Summarize before/after scores, kept fixes, masks, and open blockers in `PERF.md`.
