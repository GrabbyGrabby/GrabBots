import { describe, expect, it } from "vitest";

import { evaluateFactoryGates, issueExactCommitApproval, verifyExactCommitApproval } from "./factory-gates.ts";

describe("factory-gates", () => {
  it("passes clean diffs and binds approval strictly to commit SHA, diff, and gate summary", () => {
    const report = evaluateFactoryGates({
      commitSha: "abc123",
      authorId: "agent-coder",
      changedFiles: ["src/lib/util.ts", "src/lib/util.test.ts"],
      diffText: "+export const ok = true;\n-export const ok = false;",
    });
    expect(report.passed).toBe(true);
    expect(report.checks.every((check) => check.passed)).toBe(true);

    const selfAttempt = issueExactCommitApproval(report, { approverId: "agent-coder", excludedIds: ["agent-coder"] });
    expect(selfAttempt.ok).toBe(false);

    const issued = issueExactCommitApproval(report, { approverId: "human-reviewer", excludedIds: ["agent-coder"], now: 1_000 });
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;

    expect(verifyExactCommitApproval(issued.approval, report)).toBe(true);

    const modified = evaluateFactoryGates({
      commitSha: "abc123",
      authorId: "agent-coder",
      changedFiles: ["src/lib/util.ts", "src/lib/util.test.ts"],
      diffText: "+export const ok = true;\n+export const extra = 1;",
    });
    expect(verifyExactCommitApproval(issued.approval, modified)).toBe(false);

    const rebased = evaluateFactoryGates({
      commitSha: "def456",
      authorId: "agent-coder",
      changedFiles: ["src/lib/util.ts", "src/lib/util.test.ts"],
      diffText: "+export const ok = true;\n-export const ok = false;",
    });
    expect(verifyExactCommitApproval(issued.approval, rebased)).toBe(false);
  });

  it("blocks protected paths, policy tampering, secrets, and oversized diffs", () => {
    const report = evaluateFactoryGates({
      commitSha: "bad999",
      authorId: "agent-coder",
      changedFiles: [".env.production", "scripts/testing/repo-hygiene.test.ts"],
      diffText: "+const leak = 'sk_live_1234567890abcdef1234';\n+export const a = 1;",
      policy: { maxFiles: 1, maxChangedLines: 1 },
    });
    expect(report.passed).toBe(false);
    expect(report.checks.every((check) => !check.passed)).toBe(true);

    const approval = issueExactCommitApproval(report, { approverId: "human", excludedIds: [] });
    expect(approval.ok).toBe(false);
  });
});
