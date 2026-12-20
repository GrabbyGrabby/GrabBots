import { describe, expect, it } from "vitest";

import {
  requiresUserConfirmation,
  routeScreenDecision,
  validateVoiceScreenAction,
} from "./voice-screen-protocol.ts";

describe("voice-screen-protocol", () => {
  it("validates normalized coordinates and action payloads", () => {
    expect(validateVoiceScreenAction({ kind: "click", label: "Search button", confidence: 0.9, x: 0.5, y: 0.25 }).ok).toBe(true);
    expect(validateVoiceScreenAction({ kind: "click", label: "Off screen", confidence: 0.9, x: 1.4, y: 0.2 }).ok).toBe(false);
    expect(validateVoiceScreenAction({ kind: "type", label: "Query field", confidence: 0.9, text: "" }).ok).toBe(false);
    expect(validateVoiceScreenAction({ kind: "hotkey", label: "Copy", confidence: 0.9, keys: ["Control", "c"] }).ok).toBe(true);
    expect(validateVoiceScreenAction({ kind: "scroll", label: "Feed", confidence: 0.9, deltaY: -240 }).ok).toBe(true);
  });

  it("routes high-confidence reversible clicks fast, escalates low confidence, and confirms irreversible actions", () => {
    const safeClick = validateVoiceScreenAction({ kind: "click", label: "Open inbox", confidence: 0.92, x: 0.1, y: 0.2 });
    if (!safeClick.ok) throw new Error(safeClick.error);
    expect(routeScreenDecision(safeClick.action).route).toBe("fast_execute");

    const unsureClick = validateVoiceScreenAction({ kind: "click", label: "Small icon", confidence: 0.45, x: 0.8, y: 0.1 });
    if (!unsureClick.ok) throw new Error(unsureClick.error);
    expect(routeScreenDecision(unsureClick.action).route).toBe("escalate_planner");

    const payClick = validateVoiceScreenAction({ kind: "click", label: "Pay $49 now", confidence: 0.99, x: 0.5, y: 0.8 });
    if (!payClick.ok) throw new Error(payClick.error);
    expect(requiresUserConfirmation(payClick.action)).toBe(true);
    expect(routeScreenDecision(payClick.action).route).toBe("confirm_first");
    expect(routeScreenDecision(payClick.action, { directUserGo: true }).route).toBe("fast_execute");
  });
});
