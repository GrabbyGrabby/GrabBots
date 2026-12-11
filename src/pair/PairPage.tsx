import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, CheckCircle2, Loader2, Mail, QrCode, X } from "lucide-react";
import jsQR from "jsqr";
import { QRCodeSVG } from "qrcode.react";
import { DesktopWorkspaceSwitcher } from "../components/DesktopWorkspaceSwitcher";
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

function EdgeToEdgeScanner({
  videoRef,
  scanError,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  scanError: string | null;
}) {
  return (
    <div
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
        ["--color-hairline" as string]: "rgba(255, 255, 255, 0.12)",
        ["--color-border" as string]: "rgba(255, 255, 255, 0.12)",
      }}
      className="flex min-h-dvh w-full flex-col bg-[#0A0A0C] text-white"
    >
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-8">
        <div className="absolute left-4 top-4 z-20 max-w-[260px]">
          <DesktopWorkspaceSwitcher />
        </div>

        <div className="w-full max-w-[392px] rounded-2xl border border-white/10 bg-[#141418] p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {opening ? (
                <p role="status" className="text-[17px] font-semibold leading-snug text-white">
                  {cloudHome ? t("pair.openingCloud") : t("pair.connectingTo", { name: environment?.label ?? t("pair.thisGrabBots") })}
                </p>
              ) : connected ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-300">
                    <CheckCircle2 size={12} />
                    {t("pair.alreadyConnected")}
                  </span>
                  <h1 className="mt-2.5 text-[20px] font-semibold tracking-[-0.01em] text-white">
                    {environment?.label ?? productName()}
                  </h1>
                </>
              ) : (
                <>
                  <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-white">
                    {pairTitle(environment, mode)}
                  </h1>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#9CA3AF]">
                    {reasonWorthShowing(reason) ?? pairIntro({ mode, sent, email, cloudHome })}
                  </p>
                </>
              )}
            </div>

            {where?.origin && !connected && !opening && !scanning ? (
              <button
                type="button"
                onClick={() => {
                  setScanning(false);
                  setShowQrCode((v) => !v);
                }}
                aria-label={showQrCode ? "Hide QR" : "Show QR"}
                title={showQrCode ? "Hide QR" : "Show QR"}
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <QrCode size={15} />
              </button>
            ) : null}
          </div>

          {where && unencryptedPublic(where) ? (
            <p role="alert" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-200">
              {t("pair.notEncrypted")}
            </p>
          ) : null}

          {scanning ? (
            <div className="mt-4 flex h-[230px] flex-col">
              <EdgeToEdgeScanner videoRef={videoRef} scanError={scanError} />
            </div>
          ) : showQrCode && where?.origin ? (
            <div className="mt-4 flex items-center justify-center rounded-xl border border-white/10 bg-[#0A0A0C] p-4">
              <div className="rounded-xl bg-[#F4ECE0] p-2.5">
                <QRCodeSVG value={openInAppLink(where.origin, code)} size={156} level="M" bgColor="#F4ECE0" fgColor="#0A0A0C" />
              </div>
            </div>
          ) : null}

          <div className="mt-4">
            {opening ? null : connected ? (
              <a
                href="/"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4ECE0] px-4 py-2.5 text-[14px] font-semibold text-[#0A0A0C] no-underline transition-colors hover:bg-[#FFF9F0]"
              >
                <span>{t("pair.openApp")}</span>
                <ArrowRight size={15} />
              </a>
            ) : mode === "email" ? (
              <form onSubmit={submitEmail} className="space-y-2.5">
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
                  className="w-full py-0.5 text-center text-[12px] text-white/65 underline underline-offset-2 hover:text-white"
                >
                  {t("pair.useCode")}
                </button>
              </form>
            ) : (
              <form onSubmit={submitCode} className="space-y-2.5">
                {teamPage(environment) ? (
                  <div data-team-sign-in className="flex justify-center">
                    <a href={teamPage(environment)!} className="rounded-full bg-[#1C47A6] px-4 py-1.5 text-[12.5px] font-medium text-white no-underline">
                      {t("pair.team.open", { team: environment!.label })}
                    </a>
                  </div>
                ) : null}

                <div className="flex items-center justify-between px-1 text-[12px] text-[#9CA3AF]">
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
                  <p role="alert" className="px-2 text-[12px] text-rose-400">{problem}</p>
                ) : error ? (
                  <p className="px-2 text-[12px] text-rose-400">{error}</p>
                ) : null}

                <div className="flex items-center gap-2 pt-0.5">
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
                  <button
                    type="button"
                    onClick={() => {
                      setScanError(null);
                      setShowQrCode(false);
                      setScanning((s) => !s);
                    }}
                    aria-label={scanning ? "Close Scanner" : "Scan QR"}
                    title={scanning ? "Close Scanner" : "Scan QR"}
                    className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12]"
                  >
                    {scanning ? <X size={16} /> : <Camera size={16} />}
                  </button>
                </div>

                {emailOffered ? (
                  <div className="flex justify-end px-1 pt-0.5 text-[12px] text-white/65">
                    <button
                      type="button"
                      onClick={() => switchMode("email")}
                      className="inline-flex cursor-pointer items-center gap-1 underline underline-offset-2 hover:text-white"
                    >
                      <Mail size={12} />
                      <span>Email sign-in</span>
                    </button>
                  </div>
                ) : null}
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
