import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, CheckCircle2, Loader2, Mail, QrCode, X } from "lucide-react";
import jsQR from "jsqr";
import { QRCodeSVG } from "qrcode.react";
import { DesktopWorkspaceSwitcher } from "../components/DesktopWorkspaceSwitcher";
import LazyFuzzyCritterFooter from "../components/ui/LazyFuzzyCritterFooter";
import { productName } from "../lib/brand";
import {
  isMarketingWebsiteOrigin,
  pairMobileTarget,
  parsePairingInput,
  type ParsedPairingTarget,
} from "../lib/mobile-connection";

import {
  defaultDeviceLabel,
  isConnected,
  newAttemptId,
  pairWithCode,
  readSessionState,
  reasonWorthShowing,
  rememberedTeamSignIn,
  startEmailSignIn,
  verifyEmailSignIn,
  type EnvironmentDescriptor,
  type SessionState,
} from "../lib/session";
import { pairedDestination } from "../lib/phone-pairing";
import { t } from "../lib/i18n";
import { formatPairingCode, PAIRING_INPUT_PROBLEM_KEY, readPairingInput } from "../../shared/pairing-code";
import { isPrivateHost } from "../../shared/private-host";
import { serverFetch } from "../lib/relay-server";

const darkInput =
  "w-full rounded-full border border-white/12 bg-[#16161B] px-4 py-2.5 text-[14px] text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/35 focus:bg-[#1B1B22]";
const milkyConnectPill =
  "w-full cursor-pointer rounded-full bg-[#F4ECE0] px-5 py-2.5 text-[14px] font-semibold text-[#0A0A0C] shadow-md transition-all duration-200 active:scale-[0.98] hover:bg-[#FFF9F0] disabled:cursor-not-allowed disabled:bg-[#E7DED0]/85 disabled:text-[#0A0A0C]/55";
const creamyQrButton =
  "inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F4ECE0] px-5 py-2.5 text-[13.5px] font-semibold text-[#0A0A0C] shadow-md transition-all duration-200 active:scale-[0.97] hover:bg-[#FFF9F0]";

/** Only the desktop app pairs from a link at once; a browser asks, so a sent link cannot sign it in unseen. */
export function pairsAutomatically(initialCode: string | null, desktop = typeof window !== "undefined" && Boolean(window.ogb?.workspaces)): boolean {
  return Boolean(initialCode) && desktop;
}

export function pairIntro({ mode, sent, email, cloudHome }: { mode: "email" | "code" | null; sent: boolean; email: string; cloudHome: boolean }): string {
  if (mode === "email") return sent ? t("pair.intro.emailSent", { email }) : t("pair.intro.email");
  if (cloudHome) return t("pair.intro.cloud", { app: productName(), open: t("cloudHome.connect"), section: t("settings.section.cloudAccount") });
  return t("pair.intro.code");
}

/** The sentence for a wrong kind of code (an email's sign-in code, an old six-digit code, a script key), else null. */
export function codeProblem(code: string): string | null {
  const read = readPairingInput(code);
  return read.kind === "wrong" && read.problem !== "notACode" ? t(PAIRING_INPUT_PROBLEM_KEY[read.problem]) : null;
}

export function codeReady(code: string): boolean {
  const kind = readPairingInput(code).kind;
  return kind === "code" || kind === "credential";
}

/** The phone app opens this server with the code already filled in. */
export function openInAppLink(origin: string, code: string): string {
  const read = readPairingInput(code);
  const filled = read.kind === "code" ? `&code=${encodeURIComponent(formatPairingCode(read.code))}` : "";
  return `grabbots://pair?address=${encodeURIComponent(origin)}${filled}`;
}

/** Plain http to the open internet: the session cookie and every chat would cross it readable. */
export function unencryptedPublic(where: { protocol: string; hostname: string }): boolean {
  return where.protocol === "http:" && !isPrivateHost(where.hostname);
}

/** A team's Cloud: the person's team page on GrabBots Cloud, as their signed-in session told this browser (never before
 * sign-in), where they open it again. Only an https page (or a loopback fixture's). */
export function teamPage(environment: EnvironmentDescriptor | null, remembered: string | null = rememberedTeamSignIn()): string | null {
  if (!environment?.capabilities?.cloudTeam || typeof remembered !== "string") return null;
  try {
    const url = new URL(remembered);
    const loopback = url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    return (url.protocol === "https:" || loopback) && !url.username && !url.password && !url.hash ? url.href : null;
  } catch {
    return null;
  }
}

export function pairTitle(environment: EnvironmentDescriptor | null, mode: "email" | "code" | null): string {
  if (environment?.capabilities?.cloudTeam) return environment.label;
  if (environment?.capabilities?.cloudHome) return t("pair.myCloud");
  return t(mode === "email" ? "pair.signInTo" : "pair.connectTo", { name: environment?.label ?? t("pair.thisGrabBots", { app: productName() }) });
}

/** A team's page whose session ended because its person is no longer in the team: one sentence, nothing that can't work. */
export function TeamLeftPage({ team }: { team: string | null }) {
  return (
    <main data-team-left className="flex min-h-screen items-center justify-center bg-[#0A0A0C] px-6 text-white">
      <p role="status" className="max-w-[420px] text-[16px]">
        {t("homeLine.left", { name: team ?? t("pair.thisGrabBots", { app: productName() }) })}
      </p>
    </main>
  );
}

function BezelDots({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {[0, 1, 2, 3].map((dot) => (
        <span
          key={dot}
          className={`size-1.5 rounded-full transition-colors ${dot === activeIndex ? "bg-[#F4ECE0]" : "bg-white/30"}`}
        />
      ))}
    </div>
  );
}

function EdgeToEdgeScanner({
  videoRef,
  scanError,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  scanError: string | null;
}) {
  return (
    <div
      style={{ animation: "gbCardIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) both" }}
      className="relative flex min-h-0 flex-1 w-full items-center justify-center overflow-hidden rounded-[22px] bg-[#0A0A0C]"
    >
      <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-3">
        <span className="rounded-full bg-black/75 px-3 py-1 text-[11px] font-medium text-[#F4ECE0] backdrop-blur-md">
          Align QR inside square
        </span>
        <div className="relative aspect-square w-36 max-w-[62%]">
          <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-2xl border-l-2 border-t-2 border-[#F4ECE0]" />
          <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-2xl border-r-2 border-t-2 border-[#F4ECE0]" />
          <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-2xl border-b-2 border-l-2 border-[#F4ECE0]" />
          <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-2xl border-b-2 border-r-2 border-[#F4ECE0]" />
          <span
            style={{ animation: "gbScanSweep 2.1s ease-in-out infinite" }}
            className="absolute inset-x-3 top-1/2 h-0.5 rounded-full bg-[#F4ECE0] shadow-[0_0_14px_#F4ECE0]"
          />
        </div>
        <span className="text-[10.5px] font-medium text-white/80">Auto-connects on scan</span>
      </div>
      {scanError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 p-4 text-center text-[12px] leading-snug text-amber-200">
          {scanError}
        </div>
      )}
    </div>
  );
}

export function PairPage({ initialCode, initialEmail = null, reason }: { initialCode: string | null; initialEmail?: string | null; reason?: string }) {
  const [code, setCode] = useState(initialCode ?? "");
  const [serverAddress, setServerAddress] = useState("");
  const [scanning, setScanning] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parsedTargetRef = useRef<ParsedPairingTarget | null>(null);
  const [label] = useState(defaultDeviceLabel());
  const [environment, setEnvironment] = useState<EnvironmentDescriptor | null>(null);
  const [session, setSession] = useState<SessionState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState(() => newAttemptId());
  const [mode, setMode] = useState<"email" | "code">(initialEmail && !initialCode ? "email" : "code");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [opening, setOpening] = useState(() => pairsAutomatically(initialCode));

  useEffect(() => {
    if (!opening || !initialCode) return;
    let active = true;
    void pairWithCode({ code: initialCode, label, attemptId }).then((result) => {
      if (!active) return;
      if (result.ok) {
        location.replace(pairedDestination(location.search));
        return;
      }
      setOpening(false);
      setError(result.error);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void serverFetch("/.well-known/grabbots/environment")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: EnvironmentDescriptor | null) => {
        setEnvironment(d);
      })
      .catch(() => {
        setEnvironment(null);
      });
    void readSessionState().then(setSession);
  }, []);

  const isCapacitorLocal =
    typeof window !== "undefined" &&
    Boolean((window as unknown as { Capacitor?: unknown }).Capacitor) &&
    typeof location !== "undefined" &&
    location.hostname === "localhost";
  const connected = isCapacitorLocal ? false : isConnected(session);
  const emailOffered = environment?.capabilities?.emailSignIn === true;
  const cloudHome = environment?.capabilities?.cloudHome === true;
  const problem = codeProblem(code);
  const where = typeof location !== "undefined" && typeof location.protocol === "string" ? location : null;

  async function executePair(target: ParsedPairingTarget) {
    setBusy(true);
    setError(null);
    if (isCapacitorLocal || target.origins.length > 0 || target.relay) {
      const result = await pairMobileTarget(target, label, attemptId);
      setBusy(false);
      if (result.ok) {
        location.replace(isCapacitorLocal ? "/" : pairedDestination(location.search));
        return;
      }
      setError(result.error);
      return;
    }

    const result = await pairWithCode({ code: target.credential || code, label, attemptId });
    setBusy(false);
    if (result.ok) {
      location.replace(pairedDestination(location.search));
      return;
    }
    setError(result.error);
  }

  function applyPastedLinkOrCode(raw: string, autoConnect = false): boolean {
    const parsed = parsePairingInput(raw, serverAddress);
    if (!parsed) return false;
    parsedTargetRef.current = parsed;
    if (parsed.displayOrigin) setServerAddress(parsed.displayOrigin);
    if (parsed.credential) setCode(parsed.credential);
    if (autoConnect && (parsed.credential || parsed.relay)) {
      void executePair(parsed);
    }
    return Boolean(parsed.credential || parsed.displayOrigin);
  }

  useEffect(() => {
    if (!scanning) return;
    let active = true;
    let stream: MediaStream | null = null;
    let rafId = 0;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        const Detector = (window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>> };
        }).BarcodeDetector;
        const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;

        const tick = async () => {
          if (!active || !videoRef.current) return;
          const v = videoRef.current;
          try {
            let raw: string | undefined;
            if (detector && v.readyState >= 2) {
              const codes = await detector.detect(v).catch(() => []);
              raw = codes[0]?.rawValue;
            }
            if (!raw && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
              const canvas = (canvasRef.current ??= document.createElement("canvas"));
              if (canvas.width !== v.videoWidth || canvas.height !== v.videoHeight) {
                canvas.width = v.videoWidth;
                canvas.height = v.videoHeight;
              }
              const ctx = canvas.getContext("2d", { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const decoded = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
                if (decoded?.data) raw = decoded.data;
              }
            }
            if (raw) {
              setScanning(false);
              if (!applyPastedLinkOrCode(raw, true)) setCode(raw);
              return;
            }
          } catch {}
          if (active) rafId = requestAnimationFrame(() => void tick());
        };
        rafId = requestAnimationFrame(() => void tick());
      } catch {
        if (active) setScanError("Camera access required — enable Camera or paste link below.");
      }
    }

    void startCamera();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    const target =
      parsedTargetRef.current && (parsedTargetRef.current.credential === code.trim() || !code.trim())
        ? parsedTargetRef.current
        : parsePairingInput(code.trim(), serverAddress.trim());

    if (target) {
      if (target.origins.length > 0 && isMarketingWebsiteOrigin(target.origins[0]!) && !target.relay) {
        setError("That URL is the GrabBots website, not a running desktop or server host.");
        return;
      }
      await executePair(target);
      return;
    }

    setBusy(true);
    setError(null);
    const result = await pairWithCode({ code, label, attemptId });
    setBusy(false);
    if (result.ok) {
      location.replace(pairedDestination(location.search));
      return;
    }
    setError(result.error);
  }

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = sent ? await verifyEmailSignIn({ email, code: otp, label }) : await startEmailSignIn(email);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (sent) {
      location.replace(pairedDestination(location.search));
      return;
    }
    setSent(true);
  }

  function switchMode(next: "email" | "code") {
    setMode(next);
    setError(null);
  }

  const canConnect =
    !busy &&
    (codeReady(code) || code.startsWith("omb_pair_") || /^\d{6}$/.test(code.trim()) || /^https?:\/\//i.test(serverAddress.trim()));
  const activeDot = connected ? 3 : scanning ? 1 : mode === "email" ? 2 : 0;

  return (
    <div
      style={{
        ["--color-app" as string]: "#0A0A0C",
        ["--color-background" as string]: "#0A0A0C",
        ["--color-card" as string]: "#141418",
        ["--color-panel" as string]: "#141418",
        ["--color-surface" as string]: "#1B1D24",
        ["--color-inset" as string]: "#141418",
        ["--color-ink" as string]: "#FFFFFF",
        ["--color-foreground" as string]: "#FFFFFF",
        ["--color-ink-secondary" as string]: "#9CA3AF",
        ["--color-muted-foreground" as string]: "#9CA3AF",
        ["--color-hairline" as string]: "rgba(255, 255, 255, 0.14)",
        ["--color-border" as string]: "rgba(255, 255, 255, 0.12)",
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className="fcf-pair-stage flex h-dvh w-full flex-col justify-between overflow-hidden bg-[#0A0A0C] text-white"
    >
      <style>{`
        @keyframes gbCardIn {
          from { opacity: 0; transform: translateY(10px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes gbScanSweep {
          0%, 100% { transform: translateY(-48px); }
          50% { transform: translateY(48px); }
        }
        .fcf-pair-stage .fcf-root {
          padding: 4px 16px 0 !important;
          border-top: 0 !important;
          background: #0A0A0C !important;
        }
        .fcf-pair-stage .fcf-top,
        .fcf-pair-stage .fcf-bottom,
        .fcf-pair-stage .fcf-haze {
          display: none !important;
        }
        .fcf-pair-stage .fcf-word {
          margin: clamp(32px, 5vh, 48px) 0 0 !important;
          opacity: 0.92;
        }
      `}</style>

      <main className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-4 pt-3 pb-1">
        <div className="absolute left-3 top-3 z-20 max-w-[260px]">
          <DesktopWorkspaceSwitcher />
        </div>

        <div
          style={{ animation: "gbCardIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both" }}
          className="flex h-full max-h-[550px] w-full max-w-[392px] flex-col justify-between gap-2.5"
        >
          {/* ── Single Modern Curved Cobalt Card: switches cleanly between hero copy and edge-to-edge scanner ── */}
          <div
            className={`relative flex min-h-[240px] flex-1 flex-col justify-between overflow-hidden rounded-[28px] bg-[#1C47A6] text-white shadow-xl transition-all duration-200 ${
              scanning ? "gap-2.5 p-2.5" : "gap-3 p-5"
            }`}
          >
            {scanning ? (
              <EdgeToEdgeScanner videoRef={videoRef} scanError={scanError} />
            ) : showQrCode && where?.origin ? (
              <div
                style={{ animation: "gbCardIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both" }}
                className="flex min-h-0 flex-1 items-center justify-center"
              >
                <div className="flex aspect-square h-full max-h-[196px] items-center justify-center rounded-[22px] bg-[#F4ECE0] p-3 shadow-md">
                  <QRCodeSVG value={openInAppLink(where.origin, code)} size={156} level="M" bgColor="#F4ECE0" fgColor="#0A0A0C" />
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  {opening ? (
                    <p role="status" className="text-[18px] font-semibold leading-tight text-white">
                      {cloudHome ? t("pair.openingCloud") : t("pair.connectingTo", { name: environment?.label ?? t("pair.thisGrabBots") })}
                    </p>
                  ) : connected ? (
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4ECE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0A0A0C]">
                        <CheckCircle2 size={12} />
                        Paired
                      </span>
                      <h1 className="mt-2 text-[26px] font-bold uppercase leading-[0.98] tracking-[-0.03em] text-white">
                        READY TO
                        <br />
                        CONTROL.
                      </h1>
                    </div>
                  ) : (
                    <h1 className="text-[26px] font-bold uppercase leading-[0.95] tracking-[-0.03em] text-white">
                      PAIR.
                      <br />
                      CONNECT.
                      <br />
                      CONTROL.
                    </h1>
                  )}
                </div>

                <div className="my-auto pt-1">
                  <p className="max-w-[26ch] text-[12.5px] leading-snug text-white/90">
                    {connected
                      ? `${environment?.label ?? "GrabBots Squad"} is linked and synced.`
                      : reasonWorthShowing(reason) ?? pairTitle(environment, mode)}
                  </p>
                  {where && unencryptedPublic(where) ? (
                    <p role="alert" className="mt-1.5 rounded-xl bg-black/30 px-2.5 py-1 text-[11px] text-amber-200">
                      {t("pair.notEncrypted")}
                    </p>
                  ) : null}
                </div>
              </>
            )}

            <div className={`flex shrink-0 flex-col gap-2 ${scanning ? "px-1 pb-0.5" : "pt-1"}`}>
              {!opening && !connected && mode === "code" && (
                <button
                  type="button"
                  onClick={() => {
                    setScanError(null);
                    setShowQrCode(false);
                    setScanning((s) => !s);
                  }}
                  className={creamyQrButton}
                >
                  {scanning ? <X size={15} /> : <Camera size={15} />}
                  <span>{scanning ? "Close Scanner" : "Scan QR"}</span>
                </button>
              )}
              <div className="flex items-center justify-between text-[11px] text-white/75">
                <BezelDots activeIndex={activeDot} />
                {where?.origin && !connected && !opening && !scanning ? (
                  <button
                    type="button"
                    onClick={() => {
                      setScanning(false);
                      setShowQrCode((v) => !v);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[#F4ECE0] underline underline-offset-2 hover:text-white"
                  >
                    <QrCode size={12} />
                    <span>{showQrCode ? "Hide QR" : "Show QR"}</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* ── Minimal Lower Dark Controls ── */}
          {opening ? null : connected ? (
            <div className="shrink-0 space-y-2">
              <a
                href="/"
                className="flex w-full items-center justify-between rounded-full bg-[#F4ECE0] p-1 pr-4 text-[14px] font-semibold text-[#0A0A0C] no-underline"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#0A0A0C] text-white">
                  <ArrowRight size={15} />
                </span>
                <span className="flex-1 text-center">{t("pair.openApp")}</span>
              </a>
            </div>
          ) : mode === "email" ? (
            <form onSubmit={submitEmail} className="shrink-0 space-y-2">
              <label className="sr-only" htmlFor="signin-email">
                {t("cloudBuy.signIn.email")}
              </label>
              <input
                id="signin-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSent(false);
                  setOtp("");
                }}
                placeholder="Email address"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                className={darkInput}
              />
              {sent && (
                <input
                  id="signin-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="8-digit sign-in code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  spellCheck={false}
                  className={`${darkInput} font-mono tracking-[0.14em]`}
                />
              )}
              {error && <p className="px-2 text-[12px] text-rose-400">{error}</p>}
              <button
                type="submit"
                disabled={busy || !email.includes("@") || (sent && otp.replace(/\D/g, "").length < 8)}
                className={milkyConnectPill}
              >
                {t(busy ? (sent ? "pair.signingIn" : "pair.sending") : sent ? "pair.signIn" : "cloudBuy.signIn.send")}
              </button>
              <button
                type="button"
                onClick={() => switchMode("code")}
                className="w-full py-0.5 text-center text-[11.5px] text-white/65 underline underline-offset-2 hover:text-white"
              >
                {t("pair.useCode")}
              </button>
            </form>
          ) : (
            <form onSubmit={submitCode} className="shrink-0 space-y-2">
              {teamPage(environment) ? (
                <div data-team-sign-in className="flex justify-center">
                  <a href={teamPage(environment)!} className="rounded-full bg-[#1C47A6] px-4 py-1.5 text-[12.5px] font-medium text-white no-underline">
                    {t("pair.team.open", { team: environment!.label })}
                  </a>
                </div>
              ) : null}

              <div className="flex items-center justify-between px-1 text-[11.5px] text-white/60">
                <label htmlFor="pair-code">{t("pair.code")}</label>
                {initialCode && code === initialCode ? (
                  <span id="pair-code-from-link" className="text-[11px] text-[#F4ECE0]">{t("pair.fromLink")}</span>
                ) : null}
              </div>

              <input
                id="pair-code"
                value={code}
                onChange={(e) => {
                  const v = e.target.value;
                  if (!applyPastedLinkOrCode(v)) {
                    setCode(v);
                    setAttemptId(newAttemptId());
                  }
                }}
                placeholder="Code or grabbots:// link"
                aria-describedby={initialCode && code === initialCode ? "pair-code-from-link" : undefined}
                autoComplete="one-time-code"
                spellCheck={false}
                className={`${darkInput} font-mono tracking-[0.04em]`}
              />

              {problem && !code.startsWith("omb_pair_") ? (
                <p role="alert" className="px-2 text-[11.5px] text-rose-400">{problem}</p>
              ) : error ? (
                <p className="px-2 text-[11.5px] text-rose-400">{error}</p>
              ) : null}

              <button type="submit" disabled={!canConnect} className={milkyConnectPill}>
                {busy ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    {t("pair.connecting")}
                  </span>
                ) : (
                  t("pair.connect")
                )}
              </button>

              {emailOffered ? (
                <div className="flex justify-end px-1 text-[11px] text-white/65">
                  <button
                    type="button"
                    onClick={() => switchMode("email")}
                    className="inline-flex cursor-pointer items-center gap-1 underline underline-offset-2 hover:text-white"
                  >
                    <Mail size={11} />
                    <span>Email sign-in</span>
                  </button>
                </div>
              ) : null}
            </form>
          )}
        </div>
      </main>

      <div className="shrink-0">
        <LazyFuzzyCritterFooter wordmark="GrabBots" dropLabel="" />
      </div>
    </div>
  );
}
