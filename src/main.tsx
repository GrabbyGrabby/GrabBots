import "./lib/abort-polyfill";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { isCapacitorNative, isLocalPcHost } from "./lib/host-environment";
import "./styles.css";

const APP_ONLY_ROUTES = new Set(["/home", "/pair", "/desktop-viewer", "/integrations"]);
const isPublicMarketingWeb =
  !isLocalPcHost()
  && !isCapacitorNative()
  && !APP_ONLY_ROUTES.has(location.pathname)
  && !new URLSearchParams(location.search).has("web");

if (isPublicMarketingWeb) {
  void import("./features/grabbots/components/WebMarketingRouter").then(({ WebMarketingRouter }) => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <WebMarketingRouter />
      </StrictMode>,
    );
  });
} else {
  // Keep title assignment ahead of bootstrapBrand() for packaged desktop startup checks.
  document.title = "GrabBots";
  void import("./app-bootstrap").then(({ bootFullApp }) => bootFullApp());
}
