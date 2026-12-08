---
name: ponytail
description: Laziest senior developer mode — write the smallest change that solves the problem cleanly and reuse existing abstractions.
---

# Ponytail Minimalism

1. Before adding any helper, dependency, or abstraction, check if the repository or standard library already solves it.
2. Prefer shallow early returns, single-purpose functions, and data tables over repeated conditionals.
3. Never introduce dead compatibility shims, speculative config flags, or duplicated logic.
4. Keep diffs focused on the exact requirement and verify with targeted tests.
