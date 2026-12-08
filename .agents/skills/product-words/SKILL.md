---
name: product-words
description: Use measurable UX, latency, motion, density, and copy criteria (from sorrycc/product-words) instead of vague requests when auditing or improving GrabBots UI.
---

# Product Words & Thresholds

Always express UI/performance work with measurable thresholds:

1. **Speed & Perceived Latency**: visible feedback `< 100 ms`; Doherty threshold `< 400 ms`; loading indicator after `1 s`; progress + cancel after `10 s`; stale-while-revalidate; optimistic updates with rollback + toast.
2. **Motion**: frequency-gated (no animation on shortcuts or daily high-frequency navigation); `ease-out` only (`cubic-bezier(0.23, 1, 0.32, 1)`), interruptible; zero layout shift (`CLS < 0.1`); respect `prefers-reduced-motion`.
3. **Density & Stability**: `tabular-nums` for numbers/counters; fixed slots for status dots/icons so rows never shift; one primary action per viewport (`<= 3` secondary); never nest cards inside cards.
4. **Error & Recovery**: Undo over confirm when safe; poka-yoke inputs; discard stale async responses (`AbortController` / latest-request guard); show actionable cause + next step, never raw internal error codes.
