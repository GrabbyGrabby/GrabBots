import { useEffect, useRef, useState } from "react";
import { Show, SignInButton, UserButton } from "@clerk/react";
import { Camera, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { DesktopWorkspaceSwitcher } from "../components/DesktopWorkspaceSwitcher";
import { EyeTracker } from "../components/EyeTracker";
import { productName } from "../lib/brand";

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

const input = "mt-1.5 w-full rounded-2xl border border-hairline/30 bg-[#F3F4F6] dark:bg-inset px-4 py-2.5 text-[14px] text-ink outline-none transition-colors focus:border-ink/40 focus:bg-card";
const button = "mt-5 w-full rounded-full bg-[#09090b] dark:bg-white px-4 py-3 text-[14px] font-medium text-white dark:text-[#09090b] transition-opacity hover:opacity-90 disabled:opacity-45";
const fieldLabel = "mt-4 block text-[12px] font-medium text-ink-secondary";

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
  } catch { return null; }
}

export function pairTitle(environment: EnvironmentDescriptor | null, mode: "email" | "code" | null): string {
  if (environment?.capabilities?.cloudTeam) return environment.label;
  if (environment?.capabilities?.cloudHome) return t("pair.myCloud");
  return t(mode === "email" ? "pair.signInTo" : "pair.connectTo", { name: environment?.label ?? t("pair.thisGrabBots", { app: productName() }) });
}

/** A team's page whose session ended because its person is no longer in the team: one sentence, nothing that can't work. */
export function TeamLeftPage({ team }: { team: string | null }) {
  return <main data-team-left className="flex min-h-screen items-center justify-center bg-app px-6 text-ink">
    <p role="status" className="max-w-[420px] text-[16px]">{t("homeLine.left", { name: team ?? t("pair.thisGrabBots", { app: productName() }) })}</p>
  </main>;
}

export function PairPage({ initialCode, initialEmail = null, reason }: { initialCode: string | null; initialEmail?: string | null; reason?: string }) {
  const [code, setCode] = useState(initialCode ?? "");
  const [serverAddress, setServerAddress] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasClerk = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
  const [label, setLabel] = useState(defaultDeviceLabel());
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
      if (result.ok) { location.replace(pairedDestination(location.search)); return; }
      setOpening(false);
      setError(result.error);
    });
    return () => { active = false; };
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

  const isCapacitorLocal = typeof window !== "undefined" && Boolean((window as unknown as { Capacitor?: unknown }).Capacitor) && typeof location !== "undefined" && location.hostname === "localhost";
  const connected = isCapacitorLocal ? false : isConnected(session);
  const emailOffered = environment?.capabilities?.emailSignIn === true;
  const cloudHome = environment?.capabilities?.cloudHome === true;
  const ownServer = !cloudHome && environment?.capabilities?.cloudTeam !== true;
  const problem = codeProblem(code);
  const where = typeof location !== "undefined" && typeof location.protocol === "string" ? location : null;

  function applyPastedLinkOrCode(raw: string): boolean {
    const trimmed = raw.trim();
    if (!/^https?:\/\//i.test(trimmed) && !/^grabbots:\/\//i.test(trimmed)) return false;
    try {
      const u = new URL(trimmed);
      let targetOrigin = u.origin;
      let extractedCode = u.searchParams.get("code") ?? "";
      if (!extractedCode && u.hash) {
        const hashParams = new URLSearchParams(u.hash.replace(/^#/, ""));
        extractedCode = hashParams.get("code") ?? "";
      }
      if (u.protocol === "grabbots:") {
        const addr = u.searchParams.get("address");
        if (addr) targetOrigin = new URL(addr).origin;
      }
      if (targetOrigin && /^https?:\/\//i.test(targetOrigin)) {
        setServerAddress(targetOrigin);
      }
      if (extractedCode) setCode(extractedCode);
      if (extractedCode || (targetOrigin && /^https?:\/\//i.test(targetOrigin))) {
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  useEffect(() => {
    if (!scanning) return;
    let active = true;
    let stream: MediaStream | null = null;
    let rafId = 0;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const Detector = (window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>> };
        }).BarcodeDetector;
        if (!Detector) {
          setScanError("QR camera detector unavailable on this WebView — paste the pairing link from the Windows app below.");
          return;
        }
        const detector = new Detector({ formats: ["qr_code"] });
        const tick = async () => {
          if (!active || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue;
            if (raw) {
              setScanning(false);
              if (!applyPastedLinkOrCode(raw)) setCode(raw);
              return;
            }
          } catch {}
          if (active) rafId = requestAnimationFrame(() => void tick());
        };
        rafId = requestAnimationFrame(() => void tick());
      } catch {
        if (active) setScanError("Camera permission denied — paste the pairing link from the Windows app below.");
      }
    }

    void startCamera();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [scanning]);

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    const targetOrigin = serverAddress.trim();
    const cleanOrigin = targetOrigin && /^https?:\/\//i.test(targetOrigin) ? targetOrigin.replace(/\/+$/, "") : null;
    setBusy(true);
    setError(null);
    const remoteFetch: typeof serverFetch = cleanOrigin
      ? (path, init) => fetch(path.startsWith("/") ? `${cleanOrigin}${path}` : path, init)
      : serverFetch;
    const result = await pairWithCode({ code, label, attemptId }, remoteFetch);
    setBusy(false);
    if (result.ok) {
      const dest = pairedDestination(location.search);
      location.replace(cleanOrigin ? `${cleanOrigin}${dest}` : dest);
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

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#DCE3E8] dark:bg-[#09090b] px-6 py-10 text-ink">
      <div className="absolute left-3 top-12 max-w-[280px]"><DesktopWorkspaceSwitcher /></div>
      <div className="w-full max-w-[420px] overflow-hidden rounded-[28px] border border-black/10 dark:border-white/10 bg-card shadow-[0_24px_60px_-14px_rgba(0,0,0,0.28)]">
        <div
          className="relative overflow-hidden px-7 pb-12 pt-8 text-white"
          style={{
            background: "radial-gradient(circle at 12% 85%, rgba(226,188,108,0.65) 0%, transparent 45%), radial-gradient(circle at 92% 90%, rgba(92,184,132,0.58) 0%, transparent 48%), linear-gradient(145deg, #E27150 0%, #D46042 52%, #C65339 100%)",
          }}
        >
          <div className="relative z-10 flex flex-col items-center gap-3 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-md ring-1 ring-white/30 shadow-sm">
              <EyeTracker size={44} shape="Cube" eyes="Slant" follow={70} bounce={35} />
            </div>
            {opening ? (
              <p role="status" className="text-[20px] font-normal tracking-[-0.02em] text-white">
                {cloudHome ? t("pair.openingCloud") : t("pair.connectingTo", { name: environment?.label ?? t("pair.thisGrabBots") })}
              </p>
            ) : (
              <h1 className="text-[22px] font-normal tracking-[-0.02em] text-white">
                {pairTitle(environment, mode)}
              </h1>
            )}
          </div>
        </div>
        <div className="relative z-10 -mt-6 rounded-t-[28px] bg-card px-7 pb-7 pt-6">
          {where && unencryptedPublic(where) ? <p role="alert" className="mb-4 rounded-2xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-[13px] text-warning">{t("pair.notEncrypted")}</p> : null}
          {!opening && (
            <>
              <p className="text-[14px] leading-relaxed text-ink-secondary">
                {environment && !cloudHome ? `${t("pair.version", { version: environment.version, platform: environment.platform })} ` : ""}
                {pairIntro({ mode, sent, email, cloudHome })}
              </p>
              {reasonWorthShowing(reason) && !connected ? <p className="mt-3 text-[13px] text-ink-secondary">{reasonWorthShowing(reason)}</p> : null}
              {error && cloudHome && initialCode ? <p className="mt-3 text-[13px] text-ink-secondary">{t("pair.expired", { app: productName(), open: t("cloudHome.connect"), section: t("settings.section.cloudAccount") })}</p> : null}
              {!connected && teamPage(environment) ? <div data-team-sign-in className="mt-4 flex flex-col items-start gap-1.5">
                <a href={teamPage(environment)!} className="rounded-full bg-[#09090b] dark:bg-white px-4 py-2 text-[14px] font-medium text-white dark:text-[#09090b]">{t("pair.team.open", { team: environment!.label })}</a>
                <p className="text-[13px] text-ink-secondary">{t("pair.team.openHint")}</p>
              </div> : null}
            </>
          )}
        {opening ? null : connected ? (
          <p className="mt-4 text-[14px]">
            {t("pair.alreadyConnected")}{" "}
            <a href="/" className="text-accent underline">
              {t("pair.openApp")}
            </a>
          </p>
        ) : mode === "email" ? (
          <form onSubmit={submitEmail}>
            <label className={fieldLabel} htmlFor="signin-email">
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
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              className={input}
            />
            {sent ? (
              <>
                <label className={fieldLabel} htmlFor="signin-code">
                  {t("pair.emailCode")}
                </label>
                <input
                  id="signin-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="12345678"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  spellCheck={false}
                  className={`${input} font-mono text-[15px] tracking-[0.12em]`}
                />
                <label className={fieldLabel} htmlFor="signin-label">
                  {t("pair.deviceLabel")}
                </label>
                <input id="signin-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} className={input} />
              </>
            ) : null}
            {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
            <button type="submit" disabled={busy || !email.includes("@") || (sent && otp.replace(/\D/g, "").length < 8)} className={button}>
              {t(busy ? (sent ? "pair.signingIn" : "pair.sending") : sent ? "pair.signIn" : "cloudBuy.signIn.send")}
            </button>
            {sent ? (
              <button type="button" onClick={() => setSent(false)} className="mt-3 w-full text-[13px] text-ink-secondary underline">
                {t("pair.resend")}
              </button>
            ) : null}
            <button type="button" onClick={() => switchMode("code")} className="mt-3 w-full text-[13px] text-ink-secondary underline">
              {t("pair.useCode")}
            </button>
          </form>
        ) : (
          <form onSubmit={submitCode}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-ink-secondary">Quick pair from Windows app</span>
              <button
                type="button"
                onClick={() => {
                  setScanError(null);
                  setScanning((s) => !s);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline/50 bg-inset px-3 py-1 text-[12px] font-medium text-ink transition-colors hover:bg-card"
              >
                {scanning ? <X size={13} /> : <Camera size={13} />}
                {scanning ? "Close scanner" : "Scan QR"}
              </button>
            </div>
            {scanning && (
              <div className="mb-3 overflow-hidden rounded-2xl border border-hairline/40 bg-black">
                <video ref={videoRef} playsInline muted className="h-48 w-full object-cover" />
                {scanError && <p className="p-2.5 text-[12px] text-amber-300">{scanError}</p>}
              </div>
            )}
            <label className={fieldLabel} htmlFor="pair-server-address">
              Paste link or Server URL (from Windows app)
            </label>
            <input
              id="pair-server-address"
              type="text"
              value={serverAddress}
              onChange={(e) => {
                const v = e.target.value;
                setServerAddress(v);
                applyPastedLinkOrCode(v);
              }}
              placeholder="Paste pairing link or https://grabots.fun"
              autoCapitalize="none"
              spellCheck={false}
              className={input}
            />
            <label className={fieldLabel} htmlFor="pair-code">
              {t("pair.code")}
            </label>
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
              placeholder="XXXX-XXXX-XXXX"
              aria-describedby={initialCode && code === initialCode ? "pair-code-from-link" : undefined}
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              className={`${input} font-mono text-[15px] tracking-[0.12em]`}
            />
            {initialCode && code === initialCode ? <p id="pair-code-from-link" className="mt-1 text-[12px] text-ink-secondary">{t("pair.fromLink")}</p> : null}
            <label className={fieldLabel} htmlFor="pair-label">
              {t("pair.deviceLabel")}
            </label>
            <input id="pair-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} className={input} />
            {problem ? <p role="alert" className="mt-3 text-[13px] text-danger">{problem}</p> : error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
            <button type="submit" disabled={busy || (!codeReady(code) && !/^https?:\/\//i.test(serverAddress.trim()))} className={button}>
              {t(busy ? "pair.connecting" : "pair.connect")}
            </button>
            <a
              href="https://grabots.fun/app"
              className="mt-2.5 inline-flex w-full items-center justify-center rounded-full border border-hairline/50 px-4 py-2.5 text-[13px] font-medium text-ink no-underline transition-colors hover:bg-inset"
            >
              Open GrabBots Web (grabots.fun)
            </a>
            {hasClerk && (
              <div className="mt-3 flex items-center justify-center gap-2 border-t border-hairline/40 pt-3">
                <Show when="signed-out">
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="w-full cursor-pointer rounded-full border border-hairline/50 bg-inset px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-card"
                    >
                      Sign in with Email OTP (Clerk)
                    </button>
                  </SignInButton>
                </Show>
                <Show when="signed-in">
                  <UserButton />
                  <a href="https://grabots.fun/app" className="text-[13px] font-medium text-accent underline">
                    Signed in · Open GrabBots
                  </a>
                </Show>
              </div>
            )}
            {where?.origin ? (
              <div className="mt-4 flex flex-col items-center gap-2.5 rounded-2xl border border-hairline/40 bg-inset/60 p-4 text-center">
                <div data-pair-qr="" className="rounded-xl bg-white p-2.5 shadow-sm">
                  <QRCodeSVG value={openInAppLink(where.origin, code)} size={140} level="M" bgColor="#ffffff" fgColor="#111111" />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  {t("pair.onPhone")}{" "}
                  <a href={openInAppLink(where.origin, code)} className="text-accent underline">{t("pair.openInApp", { app: productName() })}</a>
                </p>
              </div>
            ) : null}
            {ownServer ? (
              <p className="mt-3 text-[13px] text-ink-secondary">
                {t("pair.noCode")} <code className="select-all rounded bg-inset px-1.5 py-0.5 text-[12px] text-ink">npx grabbots pair</code>
              </p>
            ) : null}
            {emailOffered ? (
              <p className="mt-5 border-t border-hairline/40 pt-4 text-[13px] text-ink-secondary">
                {t("pair.invitedByEmail")}{" "}
                <button type="button" onClick={() => switchMode("email")} className="text-accent underline">
                  {t("pair.useEmail")}
                </button>
              </p>
            ) : null}
            <p className="mt-4 text-center">
              <a href="/" className="text-[12px] text-ink-secondary underline underline-offset-2 hover:text-ink">
                Back to This computer
              </a>
            </p>
          </form>
        )}
        </div>
      </div>
    </main>
  );
}
