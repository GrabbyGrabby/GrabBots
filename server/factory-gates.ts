import { createHash } from "node:crypto";

import { redactSecretsInText } from "./redact.ts";

export interface FactoryGatePolicy {
  protectedPaths: string[];
  policyPaths: string[];
  maxFiles: number;
  maxChangedLines: number;
}

export interface FactoryGateInput {
  commitSha: string;
  authorId: string;
  changedFiles: string[];
  diffText: string;
  policy?: Partial<FactoryGatePolicy>;
}

export interface FactoryGateCheck {
  id: "protected_paths" | "policy_integrity" | "secret_scan" | "diff_limits";
  passed: boolean;
  detail: string;
}

export interface FactoryGateReport {
  commitSha: string;
  diffDigest: string;
  gateSummaryHash: string;
  passed: boolean;
  checks: FactoryGateCheck[];
}

export interface ExactCommitApproval {
  commitSha: string;
  diffDigest: string;
  gateSummaryHash: string;
  approverId: string;
  approvedAt: number;
  token: string;
}

export const DEFAULT_FACTORY_POLICY: FactoryGatePolicy = {
  protectedPaths: [".env", "credentials", "id_rsa", "secrets/", "electron/signing/"],
  policyPaths: [".github/workflows/", "scripts/testing/repo-hygiene.test.ts", "AGENTS.md"],
  maxFiles: 30,
  maxChangedLines: 1500,
};

const SECRET_DIFF_PATTERNS: readonly RegExp[] = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{20,}\b/,
  /\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/,
];

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function normalizePath(file: string): string {
  return file.trim().replace(/\\/g, "/").replace(/^\.\//, "");
}

function matchesRule(path: string, rule: string): boolean {
  const cleanRule = normalizePath(rule);
  if (cleanRule.endsWith("/")) return path.startsWith(cleanRule) || path.includes(`/${cleanRule}`);
  return path === cleanRule || path.endsWith(`/${cleanRule}`) || path.startsWith(`${cleanRule}.`);
}

function countChangedLines(diffText: string): number {
  let count = 0;
  for (const line of diffText.split(/\r?\n/)) {
    if ((line.startsWith("+") && !line.startsWith("+++")) || (line.startsWith("-") && !line.startsWith("---"))) {
      count += 1;
    }
  }
  return count;
}

/** Evaluates a proposed commit offline with zero write credentials against deterministic gate policy. */
export function evaluateFactoryGates(input: FactoryGateInput): FactoryGateReport {
  const policy: FactoryGatePolicy = {
    protectedPaths: input.policy?.protectedPaths ?? DEFAULT_FACTORY_POLICY.protectedPaths,
    policyPaths: input.policy?.policyPaths ?? DEFAULT_FACTORY_POLICY.policyPaths,
    maxFiles: input.policy?.maxFiles ?? DEFAULT_FACTORY_POLICY.maxFiles,
    maxChangedLines: input.policy?.maxChangedLines ?? DEFAULT_FACTORY_POLICY.maxChangedLines,
  };
  const files = input.changedFiles.map(normalizePath).filter(Boolean);
  const protectedHits = files.filter((file) => policy.protectedPaths.some((rule) => matchesRule(file, rule)));
  const policyHits = files.filter((file) => policy.policyPaths.some((rule) => matchesRule(file, rule)));
  const addedLines = input.diffText.split(/\r?\n/).filter((line) => line.startsWith("+") && !line.startsWith("+++")).join("\n");
  const secretHit = SECRET_DIFF_PATTERNS.some((re) => re.test(addedLines)) || redactSecretsInText(addedLines) !== addedLines;
  const changedLines = countChangedLines(input.diffText);
  const withinLimits = files.length <= policy.maxFiles && changedLines <= policy.maxChangedLines;

  const checks: FactoryGateCheck[] = [
    {
      id: "protected_paths",
      passed: protectedHits.length === 0,
      detail: protectedHits.length === 0 ? "No protected paths modified." : `Protected paths touched: ${protectedHits.join(", ")}`,
    },
    {
      id: "policy_integrity",
      passed: policyHits.length === 0,
      detail: policyHits.length === 0 ? "Base gate policy files unchanged." : `Gate/policy files modified: ${policyHits.join(", ")}`,
    },
    {
      id: "secret_scan",
      passed: !secretHit,
      detail: secretHit ? "Potential secret or private key detected in added diff lines." : "No secret patterns detected in added diff lines.",
    },
    {
      id: "diff_limits",
      passed: withinLimits,
      detail: `${files.length}/${policy.maxFiles} files, ${changedLines}/${policy.maxChangedLines} changed lines.`,
    },
  ];

  const diffDigest = sha256(`${files.slice().sort().join("\n")}\n---\n${input.diffText}`);
  const gateSummaryHash = sha256(JSON.stringify(checks));
  return {
    commitSha: input.commitSha,
    diffDigest,
    gateSummaryHash,
    passed: checks.every((check) => check.passed),
    checks,
  };
}

/** Issues an approval bound to one exact commit SHA, diff digest, and passing gate summary. */
export function issueExactCommitApproval(
  report: FactoryGateReport,
  input: { approverId: string; excludedIds: string[]; now?: number },
): { ok: true; approval: ExactCommitApproval } | { ok: false; error: string } {
  const approverId = input.approverId.trim();
  if (!approverId) return { ok: false, error: "Approver ID is required." };
  if (!report.passed) return { ok: false, error: "Cannot approve a commit while deterministic gates are failing." };
  if (input.excludedIds.includes(approverId)) {
    return { ok: false, error: `Separation of duties violated: ${approverId} cannot approve their own change.` };
  }
  const approvedAt = input.now ?? Date.now();
  const token = sha256(`${report.commitSha}:${report.diffDigest}:${report.gateSummaryHash}:${approverId}`);
  return {
    ok: true,
    approval: {
      commitSha: report.commitSha,
      diffDigest: report.diffDigest,
      gateSummaryHash: report.gateSummaryHash,
      approverId,
      approvedAt,
      token,
    },
  };
}

export function verifyExactCommitApproval(approval: ExactCommitApproval, current: FactoryGateReport): boolean {
  if (!current.passed) return false;
  if (approval.commitSha !== current.commitSha) return false;
  if (approval.diffDigest !== current.diffDigest) return false;
  if (approval.gateSummaryHash !== current.gateSummaryHash) return false;
  const expected = sha256(`${current.commitSha}:${current.diffDigest}:${current.gateSummaryHash}:${approval.approverId}`);
  return approval.token === expected;
}
