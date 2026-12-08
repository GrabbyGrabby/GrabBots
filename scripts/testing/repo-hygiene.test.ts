import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function dirBytes(dir: string): number {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    total += entry.isDirectory() ? dirBytes(full) : statSync(full).size;
  }
  return total;
}

describe("repo hygiene & mechanical rule enforcement", () => {
  it("keeps AGENTS.md concise and .agents/skills/ bounded", () => {
    const agentsBytes = statSync(join(ROOT, "AGENTS.md")).size;
    expect(agentsBytes).toBeLessThanOrEqual(2500);
    expect(dirBytes(join(ROOT, ".agents", "skills"))).toBeLessThanOrEqual(1_000_000);
  });

  it("keeps removed dead dependencies and dead file islands out of the repo", () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    for (const deadDep of ["@clerk/react", "vega-themes", "@ui-sdk/react", "@ui-sdk/core"]) {
      expect(pkg.dependencies?.[deadDep]).toBeUndefined();
    }
    for (const deadPath of [
      "src/components/ui/solid-world.ts",
      "src/components/ui/solid-engine.ts",
      "src/components/ui/shape-physics.tsx",
      "src/features/grabbots/components/ScrollBotSquad.tsx",
      "server/routes/bot-page-rpc.ts",
      "server/batch-checklist.ts",
      "docs/superpowers",
      "docs/pr-screenshots",
      "docs/keep-chatting",
    ]) {
      expect(existsSync(join(ROOT, deadPath)), deadPath).toBe(false);
    }
  });

  it("enforces design tokens (no raw hex literals) in newly added lazy shell components", () => {
    const content = readFileSync(join(ROOT, "src/components/ui/LazyFuzzyCritterFooter.tsx"), "utf8");
    expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
