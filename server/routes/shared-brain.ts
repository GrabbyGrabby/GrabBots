import { join } from "node:path";
import { z } from "zod";

import { DATA_DIR } from "../config.ts";
import {
  evaluateFactoryGates,
  issueExactCommitApproval,
  verifyExactCommitApproval,
  type ExactCommitApproval,
} from "../factory-gates.ts";
import {
  extractImportCandidates,
  finishBrainCheckpoint,
  forgetBrainNote,
  installStarterPack,
  loadSharedBrain,
  saveBrainCheckpoint,
  saveSharedBrain,
  selectBrainForTask,
  STARTER_PACKS,
  upsertBrainNote,
  type BrainScope,
  type StarterPackId,
} from "../shared-brain.ts";
import { PASS, type RouteContext, type RouteHandler } from "./table.ts";

const scopeSchema = z.union([
  z.literal("global"),
  z.string().regex(/^bot:[\w-]{1,128}$/).transform((value): BrainScope => value as BrainScope),
]);

const noteBodySchema = z.object({
  kind: z.enum(["rule", "recipe", "fact"]),
  text: z.string().min(1).max(2000),
  key: z.string().min(1).max(120).optional(),
  triggers: z.array(z.string().max(80)).max(20).optional(),
  scope: scopeSchema.optional(),
  sourceBotId: z.string().min(1).max(128).optional(),
  importance: z.number().min(0.25).max(2).optional(),
  correction: z.boolean().optional(),
});

const selectBodySchema = z.object({
  task: z.string().max(2000).default(""),
  botId: z.string().max(128).optional(),
  maxChars: z.number().int().min(100).max(16_000).optional(),
  maxItems: z.number().int().min(1).max(50).optional(),
});

const checkpointBodySchema = z.object({
  task: z.string().min(1).max(400),
  nextStep: z.string().min(1).max(1000),
  sourceBotId: z.string().min(1).max(128).optional(),
});

const importBodySchema = z.object({
  raw: z.string().min(1).max(2_000_000),
});

const gateEvalSchema = z.object({
  commitSha: z.string().min(4).max(128),
  authorId: z.string().min(1).max(128),
  changedFiles: z.array(z.string().min(1).max(400)).max(2000),
  diffText: z.string().max(4_000_000),
  policy: z.object({
    protectedPaths: z.array(z.string().min(1).max(200)).max(100).optional(),
    policyPaths: z.array(z.string().min(1).max(200)).max(100).optional(),
    maxFiles: z.number().int().min(1).max(1000).optional(),
    maxChangedLines: z.number().int().min(1).max(100_000).optional(),
  }).optional(),
  approval: z.object({
    commitSha: z.string(),
    diffDigest: z.string(),
    gateSummaryHash: z.string(),
    approverId: z.string(),
    approvedAt: z.number(),
    token: z.string(),
  }).optional(),
  approveAs: z.string().min(1).max(128).optional(),
  excludedIds: z.array(z.string().min(1).max(128)).max(50).optional(),
});

export interface SharedBrainRouteDeps {
  filePath?: () => string;
}

export function createSharedBrainRoutes(deps: SharedBrainRouteDeps = {}): RouteHandler {
  const resolveFile = deps.filePath ?? (() => join(DATA_DIR, "shared-brain.json"));

  return async ({ req, res, path, method, json, readBody }) => {
    if (path === "/api/factory/gates/evaluate" && method === "POST") {
      const parsed = gateEvalSchema.safeParse(await readBody(req));
      if (!parsed.success) return json(res, 400, { error: "Invalid gate evaluation payload." });
      const report = evaluateFactoryGates({
        commitSha: parsed.data.commitSha,
        authorId: parsed.data.authorId,
        changedFiles: parsed.data.changedFiles,
        diffText: parsed.data.diffText,
        policy: parsed.data.policy,
      });
      let approvalValid: boolean | undefined;
      if (parsed.data.approval) {
        approvalValid = verifyExactCommitApproval(parsed.data.approval as ExactCommitApproval, report);
      }
      if (parsed.data.approveAs) {
        const excluded = parsed.data.excludedIds ?? [parsed.data.authorId];
        const issued = issueExactCommitApproval(report, { approverId: parsed.data.approveAs, excludedIds: excluded });
        if (!issued.ok) return json(res, 409, { error: issued.error, report });
        return json(res, 200, { report, approval: issued.approval, ...(approvalValid === undefined ? {} : { approvalValid }) });
      }
      return json(res, 200, { report, ...(approvalValid === undefined ? {} : { approvalValid }) });
    }

    if (!path.startsWith("/api/shared-brain")) return PASS;
    const file = resolveFile();

    if (path === "/api/shared-brain" && method === "GET") {
      const state = loadSharedBrain(file);
      return json(res, 200, {
        version: state.version,
        counts: {
          notes: state.notes.length,
          hardRules: state.notes.filter((note) => note.hard).length,
          recipes: state.notes.filter((note) => note.kind === "recipe").length,
          facts: state.notes.filter((note) => note.kind === "fact").length,
          openCheckpoints: state.checkpoints.filter((item) => item.status === "open").length,
        },
        packs: Object.keys(STARTER_PACKS),
        notes: state.notes,
        checkpoints: state.checkpoints,
      });
    }

    if (path === "/api/shared-brain/select" && method === "POST") {
      const parsed = selectBodySchema.safeParse(await readBody(req));
      if (!parsed.success) return json(res, 400, { error: "Invalid recall query." });
      return json(res, 200, selectBrainForTask(loadSharedBrain(file), parsed.data.task, parsed.data));
    }

    if (path === "/api/shared-brain/notes" && method === "POST") {
      const parsed = noteBodySchema.safeParse(await readBody(req));
      if (!parsed.success) return json(res, 400, { error: "Invalid shared brain note." });
      const result = upsertBrainNote(loadSharedBrain(file), parsed.data);
      if (!result.ok) return json(res, 422, { error: result.message, reason: result.reason });
      saveSharedBrain(file, result.state);
      return json(res, 200, { note: result.note, promoted: result.promoted });
    }

    let match = path.match(/^\/api\/shared-brain\/notes\/([\w-]+)$/);
    if (match && method === "DELETE") {
      const result = forgetBrainNote(loadSharedBrain(file), match[1]!);
      if (!result.removed) return json(res, 404, { error: "No such shared brain note." });
      saveSharedBrain(file, result.state);
      return json(res, 200, { ok: true, id: match[1] });
    }

    match = path.match(/^\/api\/shared-brain\/packs\/([\w-]+)$/);
    if (match && method === "POST") {
      const packId = match[1] as StarterPackId;
      if (!Object.hasOwn(STARTER_PACKS, packId)) return json(res, 404, { error: "Unknown starter pack." });
      const result = installStarterPack(loadSharedBrain(file), packId);
      saveSharedBrain(file, result.state);
      return json(res, 200, { packId, added: result.added, skipped: result.skipped });
    }

    if (path === "/api/shared-brain/import" && method === "POST") {
      const parsed = importBodySchema.safeParse(await readBody(req, 2_500_000));
      if (!parsed.success) return json(res, 400, { error: "Provide raw export JSON or text lines." });
      return json(res, 200, extractImportCandidates(parsed.data.raw));
    }

    if (path === "/api/shared-brain/checkpoints" && method === "POST") {
      const parsed = checkpointBodySchema.safeParse(await readBody(req));
      if (!parsed.success) return json(res, 400, { error: "Invalid checkpoint payload." });
      const result = saveBrainCheckpoint(loadSharedBrain(file), parsed.data);
      if (!result.ok) return json(res, 422, { error: result.message, reason: result.reason });
      saveSharedBrain(file, result.state);
      return json(res, 201, { checkpoint: result.checkpoint });
    }

    match = path.match(/^\/api\/shared-brain\/checkpoints\/([\w-]+)\/finish$/);
    if (match && method === "POST") {
      const result = finishBrainCheckpoint(loadSharedBrain(file), match[1]!);
      if (!result.updated) return json(res, 404, { error: "No such checkpoint." });
      saveSharedBrain(file, result.state);
      return json(res, 200, { ok: true, id: match[1] });
    }

    return PASS;
  };
}

let defaultHandler: RouteHandler | null = null;

// Hoisted function avoids TDZ crashes if a caller imports this module before ./table.ts.
export async function sharedBrainRoutes(ctx: RouteContext): Promise<typeof PASS | void> {
  defaultHandler ??= createSharedBrainRoutes();
  return defaultHandler(ctx);
}
