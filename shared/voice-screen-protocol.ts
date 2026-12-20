/**
 * Pure contract for voice-driven screen actions (fast-decider vs planner routing).
 * Coordinates are normalized [0, 1] against the active display viewport so clients stay resolution-independent.
 */
export type VoiceScreenActionKind =
  | "click"
  | "double_click"
  | "right_click"
  | "type"
  | "scroll"
  | "hotkey"
  | "speak"
  | "ask_confirm";

export interface VoiceScreenAction {
  kind: VoiceScreenActionKind;
  label: string;
  confidence: number;
  x?: number;
  y?: number;
  text?: string;
  keys?: string[];
  deltaY?: number;
  destructive?: boolean;
}

export type DecisionRoute =
  | { route: "fast_execute"; reason: string }
  | { route: "confirm_first"; reason: string }
  | { route: "escalate_planner"; reason: string };

const FAST_CONFIDENCE_THRESHOLD = 0.78;
const IRREVERSIBLE_LABEL_RE = /\b(?:pay|buy|purchase|checkout|book|send|post|publish|delete|remove|cancel|transfer|submit order|sign up)\b/i;
const VALID_KINDS = new Set<VoiceScreenActionKind>([
  "click",
  "double_click",
  "right_click",
  "type",
  "scroll",
  "hotkey",
  "speak",
  "ask_confirm",
]);

export function validateVoiceScreenAction(raw: unknown): { ok: true; action: VoiceScreenAction } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Action must be an object." };
  }
  const value = raw as Record<string, unknown>;
  if (typeof value.kind !== "string" || !VALID_KINDS.has(value.kind as VoiceScreenActionKind)) {
    return { ok: false, error: "Unsupported screen action kind." };
  }
  const kind = value.kind as VoiceScreenActionKind;
  if (typeof value.label !== "string" || !value.label.trim()) {
    return { ok: false, error: "Action label is required." };
  }
  if (typeof value.confidence !== "number" || !Number.isFinite(value.confidence) || value.confidence < 0 || value.confidence > 1) {
    return { ok: false, error: "Confidence must be a number between 0 and 1." };
  }
  if (kind === "click" || kind === "double_click" || kind === "right_click") {
    if (typeof value.x !== "number" || !Number.isFinite(value.x) || value.x < 0 || value.x > 1) {
      return { ok: false, error: "Normalized x coordinate must be between 0 and 1." };
    }
    if (typeof value.y !== "number" || !Number.isFinite(value.y) || value.y < 0 || value.y > 1) {
      return { ok: false, error: "Normalized y coordinate must be between 0 and 1." };
    }
  }
  if ((kind === "type" || kind === "speak") && (typeof value.text !== "string" || !value.text.length)) {
    return { ok: false, error: `Action ${kind} requires non-empty text.` };
  }
  if (kind === "hotkey" && (!Array.isArray(value.keys) || value.keys.length === 0 || !value.keys.every((k) => typeof k === "string" && k.trim().length > 0))) {
    return { ok: false, error: "Hotkey action requires a non-empty list of key names." };
  }
  if (kind === "scroll" && (typeof value.deltaY !== "number" || !Number.isFinite(value.deltaY))) {
    return { ok: false, error: "Scroll action requires numeric deltaY." };
  }
  return {
    ok: true,
    action: {
      kind,
      label: value.label.trim().slice(0, 160),
      confidence: value.confidence,
      ...(typeof value.x === "number" ? { x: value.x } : {}),
      ...(typeof value.y === "number" ? { y: value.y } : {}),
      ...(typeof value.text === "string" ? { text: value.text } : {}),
      ...(Array.isArray(value.keys) ? { keys: value.keys as string[] } : {}),
      ...(typeof value.deltaY === "number" ? { deltaY: value.deltaY } : {}),
      ...(value.destructive === true ? { destructive: true } : {}),
    },
  };
}

export function requiresUserConfirmation(action: VoiceScreenAction): boolean {
  if (action.kind === "ask_confirm") return true;
  if (action.destructive === true) return true;
  return IRREVERSIBLE_LABEL_RE.test(action.label) || (action.text !== undefined && action.kind === "click" && IRREVERSIBLE_LABEL_RE.test(action.text));
}

export function routeScreenDecision(
  action: VoiceScreenAction,
  options: { confidenceThreshold?: number; directUserGo?: boolean } = {},
): DecisionRoute {
  const threshold = options.confidenceThreshold ?? FAST_CONFIDENCE_THRESHOLD;
  if (action.kind === "ask_confirm") {
    return { route: "confirm_first", reason: "Model requested explicit user confirmation." };
  }
  if (requiresUserConfirmation(action) && !options.directUserGo) {
    return { route: "confirm_first", reason: "Irreversible voice/screen action requires explicit go." };
  }
  if (action.confidence < threshold) {
    return { route: "escalate_planner", reason: `Confidence ${action.confidence.toFixed(2)} below fast threshold ${threshold.toFixed(2)}.` };
  }
  return { route: "fast_execute", reason: "High-confidence reversible action." };
}
