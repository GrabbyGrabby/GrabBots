---
name: fastsh
description: Native Windows 10/11 command runner and output/web distiller (QwinkleTee/fastsh v1.2.0) for faster multi-pattern search and compact MCP execution.
---

# fastsh (Windows Native Runner & Distiller)

- **Repository**: `https://github.com/QwinkleTee/fastsh` (`v1.2.0`)
- **Binary asset**: `fastsh-windows-x86_64.exe` verified against `SHA256SUMS.txt`.
- **Install / Verify**: Run `node scripts/setup-fastsh.mjs --check` (or `node scripts/setup-fastsh.mjs --install` to download + verify SHA256 into `bin/` or `.tools/fastsh.exe` and preview `fastsh install --dry-run`).
- **Usage discipline**:
  - Batch independent read-only shell/search checks instead of multi-turn polling.
  - Distill long build/test logs cleanly (`< 8.8 KB` concise summaries) before passing output between turns.
