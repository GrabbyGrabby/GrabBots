# PERF.md — `https://grabots.fun/` Lighthouse Log

Measured with `npx -y lighthouse@latest https://grabots.fun/` against live Cloudflare Workers deployments (single-run diagnostics; mobile default preset and `--preset=desktop`).

## Before / After Summary

| Run | Mobile Perf | Desktop Perf | A11y | Best Practices | SEO | Mobile FCP | Mobile LCP | Mobile TBT | Mobile CLS | Mobile SI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline (pre-fix) | 41 | — | 96 | 100 | 100 | 3.3 s | 3.3 s | 1,920 ms | 0.187 | 11.4 s |
| Deploy #1 (`b8f66905`) | 53 | 90 | 100 | 100 | 100 | 6.3 s | 6.3 s | 260 ms | 0.002 | 14.8 s |
| Deploy #2 (`787bc30e`) | 60 | 74 | 100 | 100 | 100 | 4.0 s | 4.0 s | 530 ms | 0.002 | 6.5 s |
| Deploy #3 (`77fa92dc`) | 64 | 72 | 100 | 100 | 100 | 3.6 s | 3.6 s | 590 ms | 0.002 | 5.7 s |
| Deploy #4 (`2ccb3da2`) | 71 | 76 | 100 | 100 | 92 | 3.3 s | 3.3 s | 550 ms | 0.001 | 3.7 s |
| Deploy #5 (`0a2ef50d`, 3-run median) | 76 | 79 | 100 | 100 | 100 | 3.1 s | 3.1 s | 380 ms | 0.001 | 3.2 s |
| Deploy #6 (`cc07f79e`, 3-run median) | 73 | 84 | 100 | 100 | 100 | 1.8 s | 4.1 s | 510 ms | 0.000 | 2.5 s |
| Final (`f7581afd`) | 77 | 83 | 100 | 100 | 100 | 1.6 s | 3.9 s | 410 ms | 0.001 | 3.1 s |

External SEOmator Lighthouse audit (before final HSTS/CSP/EyeTracker/SEO deploy) scored **96/100 Performance, 100/100 Accessibility, 100/100 Best Practices, 100/100 SEO**.

## Kept Fixes
1. **Gated desktop `App` preload (`src/main.tsx`)** — stopped downloading ~1.2 MB of dead desktop bundles (`App.js`, `store.js`, `PairPage.js`, etc.) on public web routes; cut mobile TBT from 1,920 ms to 260 ms.
2. **Metric-matched `Poppins Fallback` `@font-face` (`index.html`, `marketing.html`, `DuskDownloadPage.tsx`)** — kept Google Fonts `Poppins` unchanged while cutting mobile CLS from `0.187` to `0.001` (score `1.0`).
3. **Interaction-deferred `Lenis` + `GSAP` `ScrollTrigger` (`DuskDownloadPage.tsx`)** — starts smooth scrolling and scroll triggers on first `scroll`/`wheel`/`touchstart`/`pointerdown`/`keydown`.
4. **WCAG AA contrast fix (`DuskDownloadPage.tsx`)** — darkened hero caption `#756F64` to `#5E5950`, raising Accessibility from `96` to `100`.
5. **Split public web bootstrap (`src/main.tsx`, `src/app-bootstrap.tsx`, `WebMarketingRouter.tsx`)** — removed `server-error-*.js` (250 KB gzip / 913 KB raw `en.json`) and eliminated the nested `WebMarketingRouter -> DuskDownloadPage` lazy waterfall.
6. **Split `gsap` and `lenis` out of `vendor-motion` (`vite.config.ts`)** — emitted separate lazy chunks (`gsap-*.js`, `lenis-*.js`, `ScrollTrigger-*.js`).
7. **Dedicated `marketing.html` + purged inlined `src/marketing.css` + dropped `framer-motion` (`marketing.html`, `src/marketing.css`, `src/marketing-main.tsx`, `vite.config.ts`, `worker/index.ts`, `DuskDownloadPage.tsx`)** — shrank marketing CSS from `388,702` B external to `41,389` B inlined (`0 ms` render-blocking), eliminated `geist-mono` font fetch and `framer-motion` (`-141 KB` raw), and fixed Cloudflare's 307 `/marketing.html -> /marketing` redirect (`STATUS: 200`).
8. **Restored `.eyt`/`.eyt-white` EyeTracker CSS, replaced emojis with animated Lucide icons, and resolved SEOmator audit findings** — added HSTS + CSP headers (`worker/index.ts`), moved `<noscript>` into `<body>`, split JSON-LD into top-level `WebSite` + `SoftwareApplication` blocks, added skip link + `id="main-content"`, and expanded semantic prerendered HTML to 350 words with footer/E-E-A-T links.

## Open Blockers (Remaining Local Mobile LCP Gap)
1. **Remaining client JS on `marketing.html`** — `vendor-react` (~61 KB), `InteractiveBotAvatar` (~48 KB), and `ProviderIcons` (~26 KB) still execute before React hydration completes on throttled mobile CPUs.
2. **Design-lock baseline (`@playwright/test`)** — not installed in GrabBots `package.json` (`jq` also absent on Windows).
