# GrabBots Agent Notes

- Verify server/conversation changes against an isolated fixture per [`docs/verification/README.md`](docs/verification/README.md); never mutate live user data.
- Follow [`DESIGN.md`](DESIGN.md) tokens; specify numeric UI/perf thresholds (`<100ms` visual response, `CLS < 0.1`, `<400ms` main-path steps) rather than vague prose.
- Keep edits surgical: no speculative abstractions, no silent fallbacks, no dead code or unused dependencies.
- On Windows, prefer `scripts/setup-fastsh.mjs` / batched commands over multi-turn polling.
- Comments explain only *why* (external OS/browser/protocol constraint, license, public contract in `shared/`, or security invariant) — never narrate *what*, history, or file pointers.
- Enforce rules in types, tests, or lints (`scripts/testing/repo-hygiene.test.ts`), not extra prose.
