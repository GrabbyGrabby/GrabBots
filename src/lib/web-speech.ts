import type { SpeechBridge } from "./fish-speech";
import { t } from "./i18n";

type SpeechRecognitionCtor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type Line = Parameters<Parameters<SpeechBridge["onSpeechTranscript"]>[0]>[0];
type End = Parameters<Parameters<SpeechBridge["onSpeechEnd"]>[0]>[0];

function recognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function webSpeechAvailable(): boolean {
  return recognitionCtor() !== null;
}

const transcriptListeners = new Set<(line: Line) => void>();
const endListeners = new Set<(info: End) => void>();

let generation = 0;
let activeRecognition: InstanceType<SpeechRecognitionCtor> | null = null;
let silenceTimer: ReturnType<typeof setTimeout> | null = null;
let maxTimer: ReturnType<typeof setTimeout> | null = null;
let latestTranscript = "";
let finished = false;

const emitTranscript = (line: Line) => Array.from(transcriptListeners).forEach((fn) => fn(line));
const emitEnd = (info: End) => Array.from(endListeners).forEach((fn) => fn(info));

function clearTimers() {
  if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null; }
  if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
}

function teardown() {
  generation += 1;
  clearTimers();
  const current = activeRecognition;
  activeRecognition = null;
  if (current) {
    current.onresult = null;
    current.onerror = null;
    current.onend = null;
    try { current.abort(); } catch {}
  }
}

function finishTurn(gen: number) {
  if (gen !== generation || finished) return;
  finished = true;
  clearTimers();
  const current = activeRecognition;
  activeRecognition = null;
  if (current) {
    current.onresult = null;
    current.onerror = null;
    current.onend = null;
    try { current.stop(); } catch {}
  }
  const text = latestTranscript.trim();
  latestTranscript = "";
  if (text) emitTranscript({ partial: false, text });
  emitEnd({ code: 0, reason: "completed" });
}

export const webSpeech: SpeechBridge = {
  async speechStart(options) {
    teardown();
    const gen = generation;
    const Ctor = recognitionCtor();
    if (!Ctor) {
      emitEnd({ code: 1, reason: "unsupported" });
      return;
    }
    latestTranscript = "";
    finished = false;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = typeof navigator !== "undefined" && navigator.language ? navigator.language : "en-US";
    activeRecognition = rec;

    const endpointMs = options?.endpointMs;
    const maxMs = options?.maxMs ?? 60_000;
    const resetSilence = () => {
      if (endpointMs === undefined) return;
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => finishTurn(gen), endpointMs);
    };
    maxTimer = setTimeout(() => finishTurn(gen), maxMs);

    rec.onresult = (event) => {
      if (gen !== generation || finished) return;
      let combined = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const segment = event.results[i]?.[0]?.transcript ?? "";
        combined += segment;
      }
      const trimmed = combined.trim();
      if (trimmed) {
        latestTranscript = trimmed;
        emitTranscript({ partial: true, text: trimmed });
        resetSilence();
      }
    };

    rec.onerror = (event) => {
      if (gen !== generation || finished) return;
      finished = true;
      clearTimers();
      activeRecognition = null;
      const code = event.error ?? "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        emitEnd({ code: 1, reason: "microphone-blocked", message: t("call.live.micBlocked") });
        return;
      }
      if (code === "audio-capture") {
        emitEnd({ code: 1, reason: "microphone-missing", message: t("call.live.micMissing") });
        return;
      }
      if (code === "no-speech" || code === "aborted") {
        emitEnd({ code: 0, reason: "completed" });
        return;
      }
      emitEnd({ code: 1, reason: "microphone-failed" });
    };

    rec.onend = () => {
      if (gen !== generation || finished) return;
      finishTurn(gen);
    };

    try {
      rec.start();
    } catch {
      if (gen !== generation) return;
      teardown();
      emitEnd({ code: 1, reason: "microphone-failed" });
    }
  },
  async speechStop() {
    teardown();
  },
  async speechFinish() {
    finishTurn(generation);
  },
  onSpeechTranscript(cb) {
    transcriptListeners.add(cb);
    return () => transcriptListeners.delete(cb);
  },
  onSpeechEnd(cb) {
    endListeners.add(cb);
    return () => endListeners.delete(cb);
  },
};
