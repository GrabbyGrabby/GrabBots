---
name: sddw
description: Spec-Driven Development Workflow: write requirements, analyze the codebase, design contracts, split into hybrid tasks, implement with TDD, verify each FR, and self-improve.
---

# Spec-Driven Development Workflow (SDDW)

Turn vague feature requests into reviewable specs before writing code. Keep each step in a clean context window and write one artifact per step under `.sddw/<feature>/`.

## Modes
- **Interactive (default):** ask one clarifying question at a time, propose options, and confirm each section before writing.
- **Auto (`--auto`):** apply best judgment without blocking, documenting every assumption inside the spec.

## Pipeline
1. **Requirements** -> `.sddw/<feature>/requirements.md`
   - Purpose, user stories, numbered functional requirements (`FR-1`, ...), acceptance criteria, constraints.
2. **Code Analysis (optional for greenfield)** -> `.sddw/code-analysis.md`
   - Existing patterns, public interfaces, flows, and repo conventions.
3. **Design** -> `.sddw/<feature>/design/design.md`
   - Architecture, data models, API contracts, failure modes, and explicit tradeoffs.
4. **Taskify** -> `.sddw/<feature>/design/tasks/task-N-<slug>.md`
   - Hybrid task files listing exact target files, acceptance checks, and dependencies while referencing `design.md` instead of duplicating it.
5. **Implement** -> execute one task at a time
   - Write failing tests first (TDD where practical), apply surgical edits, and record `implement/tasks/task-N-<slug>.done.md` with deviations.
6. **Verify** -> `.sddw/<feature>/verify/report.md`
   - Run the test suite, check every `FR-*` criterion pass/fail, and add numbered remediation tasks for any gap.
7. **Self-Improve** -> `.sddw/<feature>/self-improve/report.md`
   - Extract workflow friction and propose concrete diff updates to instructions or templates.

## Fast-Track Rule
For small edits (3 files or fewer, no new architecture), handle directly without full ceremony; redirect to the full pipeline once scope expands.
