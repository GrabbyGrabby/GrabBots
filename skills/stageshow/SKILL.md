---
name: stageshow
description: Build crisp faux product UI illustrations and animated demos (hero windows, bento tiles, cursor walkthroughs) in React and CSS without boxed screenshots or AI-template bloat.
---

# Stageshow Product UI Craft

Build believable miniature product UI that reads as a real screen in one still or a short 10-16 second animation where one thing happens.

## Core Rules
- **Simplify words, not context:** use real copy only on the 3-7 strings that carry the story; quiet placeholder bars hold the surrounding chrome.
- **Frame with intent:** never shrink a whole window into a card with even margins on four sides. Fill at least two-thirds of the stage and crop filler off an edge; keep interactive controls whole.
- **Never box a hero on a plate:** let the page ground carry the window or phone. Depth comes from surface steps, not purple glows or heavy drop shadows.
- **Every motion has a cause:** 3-5 overlapping beats plus a payoff hold. Keep exiting elements mounted so exits animate. Never swap content instantaneously when layout can glide, and never rewind data in view without a visible trigger.
- **Zero AI clichés:** no sparkles, no purple-to-pink gradients, no letter-in-a-colored-square logos, no hand-drawn phone status bars.
- **Poster frame first:** set the reduced-motion / initial screenshot frame to the clear payoff beat, never mid-transition.

## Workflow
1. Lock medium, placement, and width (about 720x340 beside copy, 900-1100 full hero, 400x300 card, plus a 358px compact mobile redesign — never a squeeze).
2. Map product tokens (theme, accent/mono palette, fidelity `minimal | standard | realistic`).
3. Write the 3-5 beat story and mark cursor targets with `data-target` / `data-cursor`.
4. Measure geometry dynamically (`getBoundingClientRect`), verify desktop and 390px mobile stills, and confirm loop seam and focus hierarchy.
