# PERF.md — `https://grabots.fun/` Lighthouse Log

Measured with `npx -y lighthouse@latest https://grabots.fun/` against live Cloudflare Workers deployments (single-run diagnostics; mobile default preset and `--preset=desktop`).

## Before / After Summary

| Run | Mobile Perf | Desktop Perf | A11y | Best Practices | SEO | Mobile FCP | Mobile LCP | Mobile TBT | Mobile CLS | Mobile SI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline (pre-fix) | 41 | — | 96 | 100 | 100 | 3.3 s | 3.3 s | 1,920 ms | 0.187 | 11.4 s |
| Deploy #1 (`b8f66905`) | 53 | 90 | 100 | 100 | 100 | 6.3 s | 6.3 s | 260 ms | 0.002 | 14.8 s |
| Deploy #2 (`787bc30e`) | 60 | 74 | 100 | 100 | 100 | 4.0 s | 4.0 s | 530 ms | 0.002 | 6.5 s |
| Deploy #3 (`77fa92dc`) | 64 | 72 | 100 | 100 | 100 | 3.6 s | 3.6 s | 590 ms | 0.002 | 5.7 s |

## Kept Fixes
1. **Gated desktop `App` preload (`src/main.tsx`)** — stopped downloading ~1.2 MB of dead desktop bundles (`App.js`, `store.js`, `PairPage.js`, etc.) on public web routes; cut mobile TBT from 1,920 ms to 260 ms.
2. **Metric-matched `Poppins Fallback` `@font-face` (`index.html`, `DuskDownloadPage.tsx`)** — kept Google Fonts `Poppins` unchanged while cutting mobile CLS from `0.187` to `0.002` (score `1.0`).
3. **Deferred `Lenis` + `GSAP` `ScrollTrigger` initialization (`DuskDownloadPage.tsx`)** — starts smooth scrolling and scroll triggers on first interaction or idle (`requestIdleCallback` timeout 2.5 s) instead of running a 60 fps rAF loop during initial load.
4. **WCAG AA contrast fix (`DuskDownloadPage.tsx`)** — darkened hero caption `#756F64` to `#5E5950`, raising Accessibility from `96` to `100`.
5. **Split public web bootstrap (`src/main.tsx`, `src/app-bootstrap.tsx`, `WebMarketingRouter.tsx`)** — removed `server-error-*.js` (250 KB gzip / 913 KB raw `en.json`) and eliminated the nested `WebMarketingRouter -> DuskDownloadPage` lazy waterfall; cut mobile Speed Index from `14.8 s` to `6.5 s`.
6. **Split `gsap` and `lenis` out of `vendor-motion` (`vite.config.ts`)** — allowed Rollup to emit separate lazy chunks (`gsap-*.js`, `lenis-*.js`, `ScrollTrigger-*.js`); pushed mobile Performance to `64` and Speed Index to `5.7 s`.

## Open Blockers (Remaining Path to 100/100)
1. **Shared render-blocking CSS (`styles-*.css`, ~60 KB, ~350 ms mobile / ~650 ms desktop)** — `index.html` ships the full desktop app + Tailwind stylesheet on `grabots.fun/`. Fixing without changing visuals requires a dedicated marketing HTML entry with its own purged stylesheet (or server-inlined critical CSS).
2. **Remaining `unused-javascript` / main-thread bootup (~350 ms FCP/LCP, ~600 ms TBT on mobile)** — `framer-motion` (`vendor-motion-*.js`), `InteractiveBotAvatar` (~48 KB), and `ProviderIcons` (~26 KB) still execute on initial marketing load. Removing `framer-motion` from `DuskDownloadPage.tsx` (in favor of CSS transitions + `IntersectionObserver`) and lazy-rendering below-the-fold `ProductShowcaseScreens` would recover most of the remaining gap.
3. **Design-lock baseline (`@playwright/test`)** — not yet installed in GrabBots (and `jq` is absent on this Windows host), so screenshot locks were not committed yet.
