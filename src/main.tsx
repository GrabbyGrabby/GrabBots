import { ClerkProvider } from "@clerk/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { bootstrapBrand, productName } from "./lib/brand";
import { loadPageLanguage } from "./lib/language-preference";
import { applySkinChoice, readSkinChoice } from "./lib/skins";
import { applyChatWidth, readChatWidth } from "./lib/chat-width";
import { applyFont, readFont } from "./lib/fonts";
import { applySoftwareRendering } from "./lib/software-rendering";
import { loadTheme, startTheme } from "./lib/theme/runtime";
import { settleInterfaceMode } from "./lib/new-look";
import { PageBoundary } from "./components/PageBoundary";
import { startDesktopLaunchMarks } from "./lib/launch-marks";
import { isCapacitorNative, isLocalPcHost } from "./lib/host-environment";
import { restoreMobileLink } from "./lib/mobile-connection";
import {
  previewBrowserSignIn,
  takeBrowserSignInFromLocation,
  takePairingCodeFromLocation,
  takeInvitedEmailFromLocation,
} from "./lib/session";
import { t } from "./lib/i18n";
import "./font-faces.css";
import "./styles.css";

// Before first paint; settleInterfaceMode must run before applySkin writes omb-skin.
settleInterfaceMode();
applySkinChoice(readSkinChoice());
applyFont(readFont());
applySoftwareRendering();
applyChatWidth(readChatWidth());
startTheme();
const pageLanguage = loadPageLanguage();

// App chunk is lazy; preload only when we'll actually use it.
const APP_ONLY_ROUTES = new Set(["/home", "/pair", "/desktop-viewer"]);
const loadApp = () =>
  import("./App").catch((error: unknown) => ({ default: (): never => { throw error; } }));
const appPage = APP_ONLY_ROUTES.has(location.pathname) ? null : loadApp();
if (appPage && isLocalPcHost()) startDesktopLaunchMarks();

async function chooseRoot(): Promise<React.ReactNode> {
  // ── Special routes ──────────────────────────────────────────────────────────
  if (location.pathname === "/pair") {
    const { BrowserSignInPage } = await import("./pair/BrowserSignInPage");
    const { PairPage } = await import("./pair/PairPage");
    const signIn = takeBrowserSignInFromLocation();
    if (signIn) {
      const preview = await previewBrowserSignIn(signIn);
      await pageLanguage;
      return preview
        ? <BrowserSignInPage credential={signIn} owner={preview.owner} team={preview.team} />
        : <PairPage initialCode={null} reason={t("pair.browser.signInFailed")} />;
    }
    return <PairPage initialCode={takePairingCodeFromLocation()} initialEmail={takeInvitedEmailFromLocation()} />;
  }

  if (location.pathname === "/desktop-viewer") {
    const { DesktopViewer } = await import("./components/DesktopViewer");
    return <DesktopViewer />;
  }

  if (location.pathname === "/integrations" && !isLocalPcHost() && !isCapacitorNative()) {
    void loadTheme();
    const { IntegrationsPage } = await import("./features/grabbots/components/IntegrationsPage");
    return <IntegrationsPage />;
  }

  // ── Desktop / local PC: load full app (web /app and /home are disabled) ──
  if (isLocalPcHost()) {
    const { default: App } = await (appPage ?? loadApp());
    void loadTheme();
    return <App />;
  }

  // ── Mobile APK (Capacitor): restore paired connection or open QR pairing ──
  if (isCapacitorNative()) {
    if (restoreMobileLink()) {
      const { default: App } = await (appPage ?? loadApp());
      void loadTheme();
      return <App />;
    }
    const { PairPage } = await import("./pair/PairPage");
    return <PairPage initialCode={takePairingCodeFromLocation()} initialEmail={takeInvitedEmailFromLocation()} />;
  }

  // ── Web: single modern homepage (DuskDownloadPage) ─────────────────────────
  // This is the marketing/download landing page shown at grabots.fun.
  // No separate /download route — the homepage IS the download page.
  void loadTheme();
  const { DuskDownloadPage } = await import("./features/grabbots/components/DuskDownloadPage");
  return <DuskDownloadPage />;
}

document.title = productName();
const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;
void Promise.all([bootstrapBrand(), chooseRoot(), pageLanguage]).then(([, root]) => {
  const content = <PageBoundary>{root}</PageBoundary>;
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      {clerkPublishableKey ? (
        <ClerkProvider publishableKey={clerkPublishableKey} afterSignOutUrl="/">
          {content}
        </ClerkProvider>
      ) : (
        content
      )}
    </StrictMode>,
  );
});
