// Android WebViews older than Chromium 116 lack AbortSignal.any / AbortSignal.timeout.
if (typeof AbortSignal !== "undefined") {
  if (typeof AbortSignal.timeout !== "function") {
    AbortSignal.timeout = (ms: number): AbortSignal => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new DOMException("TimeoutError", "TimeoutError")), ms);
      return controller.signal;
    };
  }
  if (typeof AbortSignal.any !== "function") {
    AbortSignal.any = (signals: Iterable<AbortSignal>): AbortSignal => {
      const controller = new AbortController();
      const list = Array.from(signals);
      const cleanup = () => {
        for (const s of list) s.removeEventListener("abort", onAbort);
      };
      const onAbort = (event: Event) => {
        const src = event.target as AbortSignal | null;
        controller.abort(src?.reason);
        cleanup();
      };
      for (const s of list) {
        if (s.aborted) {
          controller.abort(s.reason);
          return controller.signal;
        }
        s.addEventListener("abort", onAbort, { once: true });
      }
      return controller.signal;
    };
  }
}
