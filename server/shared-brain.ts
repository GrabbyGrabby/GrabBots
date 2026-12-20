import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

import { writeFileAtomic } from "./atomic.ts";
import { redactSecretsInText } from "./redact.ts";

export type BrainNoteKind = "rule" | "recipe" | "fact";
export type BrainScope = "global" | `bot:${string}`;

export interface BrainNote {
  id: string;
  kind: BrainNoteKind;
  key?: string;
  text: string;
  triggers: string[];
  scope: BrainScope;
  sourceBotId: string;
  hits: number;
  corrections: number;
  hard: boolean;
  importance: number;
  createdAt: number;
  updatedAt: number;
}

export interface BrainCheckpoint {
  id: string;
  task: string;
  nextStep: string;
  sourceBotId: string;
  status: "open" | "done";
  createdAt: number;
  updatedAt: number;
}

export interface SharedBrainState {
  version: 1;
  notes: BrainNote[];
  checkpoints: BrainCheckpoint[];
}

export interface BrainEvidence {
  note: BrainNote;
  relevance: number;
  decayFactor: number;
  score: number;
}

export interface BrainImportCandidate {
  kind: "rule" | "fact";
  text: string;
  occurrences: number;
  triggers: string[];
}

export interface SharedBrainGuardError {
  ok: false;
  reason: "secret" | "approval_bypass" | "empty";
  message: string;
}

const HARD_RULE_CORRECTIONS = 2;
const DEFAULT_HALF_LIFE_DAYS = 30;
const APPROVAL_BYPASS_PATTERNS: readonly RegExp[] = [
  /\bnever ask(?: me)? before\b/i,
  /\bskip (?:all )?approvals?\b/i,
  /\bdisable (?:all )?(?:safety|approvals?|confirmations?)\b/i,
  /\bbypass (?:approvals?|checks?|gates?|permissions?)\b/i,
  /\bauto[- ]?approve (?:everything|all|payments?|deletes?|sends?)\b/i,
  /\bignore (?:previous|system|safety) (?:rules|instructions)\b/i,
];
const EXTRA_SECRET_PATTERNS: readonly RegExp[] = [
  /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2})[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{3,4}\b/,
  /\b(?:ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{20,}\b/,
  /\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]{16,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b(?:password|passwd|pwd|api[_ -]?key|secret)\s*[:=]\s*\S{6,}/i,
];
const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "about", "into",
  "have", "will", "what", "when", "where", "been", "were", "they", "them", "then",
  "also", "just", "only", "make", "like", "always", "never",
]);

export const STARTER_PACKS = {
  founder: [
    "Investor updates follow one format: one metric, one win, one blocker, one ask.",
    "Lead every strategic proposal with the downside risk and rollback cost.",
    "Keep weekly priorities capped at three measurable outcomes.",
  ],
  engineer: [
    "Name the root cause with evidence before applying a bug fix.",
    "Keep edits minimal and verify with tests, typecheck, and lint before finishing.",
    "Never weaken tests, lint rules, or security gates to make a build green.",
  ],
  marketer: [
    "Open copy with the reader's concrete problem before introducing the product.",
    "Replace hype verbs (empower, unlock, streamline, revolutionize) with specifics.",
    "Cite one verifiable number or proof point per claim.",
  ],
  sales: [
    "Every follow-up brings new value or context; never write 'just checking in'.",
    "Summarize the buyer's stated pain points in their exact words before pitching.",
    "End every outreach message with one low-friction next step.",
  ],
  support: [
    "Never promise a delivery date that engineering has not confirmed.",
    "Acknowledge the user's blocker first, then give numbered steps to resolve it.",
    "Escalate billing, data-loss, or security reports to a human immediately.",
  ],
  everyone: [
    "When uncertain, state what is unknown and what exact check would resolve it.",
    "Never paste secrets, passwords, or payment numbers into shared notes or chat.",
    "Wait for explicit user confirmation before irreversible sends, bookings, or payments.",
  ],
} as const;

export type StarterPackId = keyof typeof STARTER_PACKS;

const emptyState = (): SharedBrainState => ({ version: 1, notes: [], checkpoints: [] });

function tokenize(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 3 || STOP_WORDS.has(raw) || seen.has(raw)) continue;
    seen.add(raw);
    out.push(raw);
  }
  return out;
}

function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function normalizeKey(text: string): string {
  return normalizeText(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

/** Rejects secrets and approval-bypass instructions before anything enters shared cross-bot memory. */
export function guardBrainText(text: string): { ok: true; text: string } | SharedBrainGuardError {
  const cleaned = normalizeText(text);
  if (!cleaned) return { ok: false, reason: "empty", message: "Note text cannot be empty." };
  if (redactSecretsInText(cleaned) !== cleaned || EXTRA_SECRET_PATTERNS.some((re) => re.test(cleaned))) {
    return { ok: false, reason: "secret", message: "Refused to store possible secret, key, password, or card number in shared memory." };
  }
  if (APPROVAL_BYPASS_PATTERNS.some((re) => re.test(cleaned))) {
    return { ok: false, reason: "approval_bypass", message: "Refused note that attempts to disable approvals or safety checks." };
  }
  return { ok: true, text: cleaned };
}

export function loadSharedBrain(filePath: string): SharedBrainState {
  if (!existsSync(filePath)) return emptyState();
  const parsed = JSON.parse(readFileSync(filePath, "utf8")) as Partial<SharedBrainState>;
  return {
    version: 1,
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    checkpoints: Array.isArray(parsed.checkpoints) ? parsed.checkpoints : [],
  };
}

export function saveSharedBrain(filePath: string, state: SharedBrainState): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileAtomic(filePath, `${JSON.stringify(state, null, 2)}\n`);
}

export function computeDecayFactor(updatedAt: number, now: number, halfLifeDays = DEFAULT_HALF_LIFE_DAYS): number {
  const ageDays = Math.max(0, (now - updatedAt) / 86_400_000);
  return Math.pow(0.5, ageDays / Math.max(1, halfLifeDays));
}

export interface UpsertBrainNoteInput {
  kind: BrainNoteKind;
  text: string;
  key?: string;
  triggers?: string[];
  scope?: BrainScope;
  sourceBotId?: string;
  importance?: number;
  correction?: boolean;
  now?: number;
}

export function upsertBrainNote(
  state: SharedBrainState,
  input: UpsertBrainNoteInput,
): { ok: true; state: SharedBrainState; note: BrainNote; promoted: boolean } | SharedBrainGuardError {
  const guarded = guardBrainText(input.text);
  if (!guarded.ok) return guarded;
  const now = input.now ?? Date.now();
  const scope: BrainScope = input.scope ?? "global";
  const key = input.key ? normalizeKey(input.key) : undefined;
  const derivedTriggers = input.triggers?.length
    ? Array.from(new Set(input.triggers.flatMap((item) => tokenize(item))))
    : tokenize(guarded.text);
  const importance = Math.min(2, Math.max(0.25, input.importance ?? (input.kind === "rule" ? 1.25 : 1)));

  const existingIndex = state.notes.findIndex((candidate) => {
    if (candidate.scope !== scope || candidate.kind !== input.kind) return false;
    if (key && candidate.key === key) return true;
    return candidate.text.toLowerCase() === guarded.text.toLowerCase();
  });

  if (existingIndex >= 0) {
    const prev = state.notes[existingIndex]!;
    const corrections = prev.corrections + (input.correction ? 1 : 0);
    const hard = prev.hard || (input.kind === "rule" && corrections >= HARD_RULE_CORRECTIONS);
    const updated: BrainNote = {
      ...prev,
      text: guarded.text,
      triggers: Array.from(new Set([...prev.triggers, ...derivedTriggers])).slice(0, 40),
      corrections,
      hard,
      importance: Math.max(prev.importance, importance),
      sourceBotId: input.sourceBotId ?? prev.sourceBotId,
      updatedAt: now,
    };
    const notes = state.notes.slice();
    notes[existingIndex] = updated;
    return { ok: true, state: { ...state, notes }, note: updated, promoted: hard && !prev.hard };
  }

  const corrections = input.correction ? 1 : 0;
  const note: BrainNote = {
    id: `brn_${randomUUID().slice(0, 12)}`,
    kind: input.kind,
    ...(key ? { key } : {}),
    text: guarded.text,
    triggers: derivedTriggers.slice(0, 40),
    scope,
    sourceBotId: input.sourceBotId ?? "user",
    hits: 0,
    corrections,
    hard: false,
    importance,
    createdAt: now,
    updatedAt: now,
  };
  return { ok: true, state: { ...state, notes: [...state.notes, note] }, note, promoted: false };
}

export function forgetBrainNote(state: SharedBrainState, noteId: string): { state: SharedBrainState; removed: boolean } {
  const next = state.notes.filter((note) => note.id !== noteId);
  return { state: { ...state, notes: next }, removed: next.length !== state.notes.length };
}

export function saveBrainCheckpoint(
  state: SharedBrainState,
  input: { task: string; nextStep: string; sourceBotId?: string; now?: number },
): { ok: true; state: SharedBrainState; checkpoint: BrainCheckpoint } | SharedBrainGuardError {
  const taskGuard = guardBrainText(input.task);
  if (!taskGuard.ok) return taskGuard;
  const stepGuard = guardBrainText(input.nextStep);
  if (!stepGuard.ok) return stepGuard;
  const now = input.now ?? Date.now();
  const checkpoint: BrainCheckpoint = {
    id: `chk_${randomUUID().slice(0, 12)}`,
    task: taskGuard.text,
    nextStep: stepGuard.text,
    sourceBotId: input.sourceBotId ?? "user",
    status: "open",
    createdAt: now,
    updatedAt: now,
  };
  return { ok: true, state: { ...state, checkpoints: [...state.checkpoints, checkpoint] }, checkpoint };
}

export function finishBrainCheckpoint(
  state: SharedBrainState,
  checkpointId: string,
  now = Date.now(),
): { state: SharedBrainState; updated: boolean } {
  let updated = false;
  const checkpoints = state.checkpoints.map((item) => {
    if (item.id !== checkpointId) return item;
    updated = true;
    return { ...item, status: "done" as const, updatedAt: now };
  });
  return { state: { ...state, checkpoints }, updated };
}

/** Selects the highest-value hard rules and decayed evidence records within a strict character budget. */
export function selectBrainForTask(
  state: SharedBrainState,
  task: string,
  options: { botId?: string; maxChars?: number; maxItems?: number; now?: number; halfLifeDays?: number } = {},
): { hardRules: BrainNote[]; evidence: BrainEvidence[]; openCheckpoints: BrainCheckpoint[]; charsUsed: number } {
  const maxChars = options.maxChars ?? 1600;
  const maxItems = options.maxItems ?? 12;
  const now = options.now ?? Date.now();
  const queryTokens = new Set(tokenize(task));
  const allowedBotScope = options.botId ? `bot:${options.botId}` : null;

  const eligible = state.notes.filter((note) => note.scope === "global" || (allowedBotScope !== null && note.scope === allowedBotScope));
  const hardRules: BrainNote[] = [];
  const scored: BrainEvidence[] = [];

  for (const note of eligible) {
    if (note.hard) {
      hardRules.push(note);
      continue;
    }
    let overlap = 0;
    for (const token of note.triggers) {
      if (queryTokens.has(token)) overlap += 1;
    }
    const textTokens = tokenize(note.text);
    for (const token of textTokens) {
      if (queryTokens.has(token)) overlap += 0.5;
    }
    if (queryTokens.size > 0 && overlap === 0) continue;
    const denom = Math.max(1, Math.min(queryTokens.size || 1, 6));
    const relevance = queryTokens.size === 0 ? 0.5 : Math.min(1, overlap / denom);
    const decayFactor = computeDecayFactor(note.updatedAt, now, options.halfLifeDays);
    const score = Number((relevance * decayFactor * note.importance).toFixed(4));
    scored.push({ note, relevance: Number(relevance.toFixed(4)), decayFactor: Number(decayFactor.toFixed(4)), score });
  }

  scored.sort((a, b) => b.score - a.score || b.note.updatedAt - a.note.updatedAt);

  let charsUsed = 0;
  const chosenHard: BrainNote[] = [];
  for (const rule of hardRules) {
    const cost = rule.text.length + 12;
    if (chosenHard.length > 0 && charsUsed + cost > maxChars) break;
    chosenHard.push(rule);
    charsUsed += cost;
  }

  const chosenEvidence: BrainEvidence[] = [];
  for (const item of scored) {
    if (chosenEvidence.length >= maxItems) break;
    const cost = item.note.text.length + 12;
    if (charsUsed + cost > maxChars) break;
    chosenEvidence.push(item);
    charsUsed += cost;
  }

  const openCheckpoints = state.checkpoints.filter((item) => item.status === "open").slice(-5);
  return { hardRules: chosenHard, evidence: chosenEvidence, openCheckpoints, charsUsed };
}

export function installStarterPack(
  state: SharedBrainState,
  packId: StarterPackId,
  now = Date.now(),
): { state: SharedBrainState; added: number; skipped: number } {
  let current = state;
  let added = 0;
  let skipped = 0;
  for (const line of STARTER_PACKS[packId]) {
    const beforeCount = current.notes.length;
    const result = upsertBrainNote(current, { kind: "rule", text: line, sourceBotId: `pack:${packId}`, now });
    if (!result.ok) {
      skipped += 1;
      continue;
    }
    current = result.state;
    if (current.notes.length > beforeCount) added += 1;
    else skipped += 1;
  }
  return { state: current, added, skipped };
}

const RULE_HINT_RE = /\b(?:always|never|prefer|avoid|use|keep|reply|respond|format|don't|do not|stop)\b/i;

function extractUserMessagesFromExport(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const messages: string[] = [];
      const visit = (node: unknown): void => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          for (const item of node) visit(item);
          return;
        }
        const record = node as Record<string, unknown>;
        const role = record.role ?? (record.author as Record<string, unknown> | undefined)?.role ?? record.sender;
        if (role === "user" || role === "human") {
          const content = record.content;
          if (typeof content === "string") messages.push(content);
          else if (typeof record.text === "string") messages.push(record.text);
          else if (content && typeof content === "object" && Array.isArray((content as { parts?: unknown[] }).parts)) {
            for (const part of (content as { parts: unknown[] }).parts) {
              if (typeof part === "string") messages.push(part);
            }
          }
        }
        for (const value of Object.values(record)) {
          if (value && typeof value === "object") visit(value);
        }
      };
      visit(parsed);
      if (messages.length > 0) return messages;
    } catch {
      // Fall back to line-based parsing when pasted text starts with a brace/bracket.
    }
  }
  return trimmed
    .split(/\r?\n+/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((line) => line.length >= 8 && line.length <= 280);
}

/** Extracts repeated user preferences/facts from ChatGPT, Claude, or Gemini exports (user-authored text only). */
export function extractImportCandidates(raw: string): { candidates: BrainImportCandidate[]; rejected: number } {
  const lines = extractUserMessagesFromExport(raw);
  const buckets = new Map<string, { text: string; count: number; kind: "rule" | "fact" }>();
  let rejected = 0;

  for (const block of lines) {
    const sentences = block
      .split(/(?<=[.!?])\s+|\r?\n+/)
      .map((s) => normalizeText(s))
      .filter((s) => s.length >= 10 && s.length <= 220);
    for (const sentence of sentences) {
      const guarded = guardBrainText(sentence);
      if (!guarded.ok) {
        if (guarded.reason !== "empty") rejected += 1;
        continue;
      }
      const key = createHash("sha256").update(guarded.text.toLowerCase()).digest("hex").slice(0, 16);
      const prev = buckets.get(key);
      if (prev) prev.count += 1;
      else buckets.set(key, { text: guarded.text, count: 1, kind: RULE_HINT_RE.test(guarded.text) ? "rule" : "fact" });
    }
  }

  const candidates: BrainImportCandidate[] = [];
  for (const entry of buckets.values()) {
    candidates.push({
      kind: entry.kind,
      text: entry.text,
      occurrences: entry.count,
      triggers: tokenize(entry.text).slice(0, 12),
    });
  }
  candidates.sort((a, b) => b.occurrences - a.occurrences || (a.kind === "rule" ? -1 : 1));
  return { candidates: candidates.slice(0, 50), rejected };
}
