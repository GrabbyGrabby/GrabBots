import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { MARKETING_PAGES, WebMarketingPage } from "./WebMarketingPage";

const IntegrationsPage = lazy(() =>
  import("./IntegrationsPage").then((mod) => ({ default: mod.IntegrationsPage })),
);
const DuskDownloadPage = lazy(() =>
  import("./DuskDownloadPage").then((mod) => ({ default: mod.DuskDownloadPage })),
);

function normalizePath(raw: string): string {
  const clean = raw.replace(/\/+$/, "") || "/";
  return clean === "/download" || clean === "/app" ? "/" : clean;
}

export function WebMarketingRouter() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));
  const [returnToFooter, setReturnToFooter] = useState(false);
  const pathRef = useRef(path);
  pathRef.current = path;

  useEffect(() => {
    const onPop = () => {
      const next = normalizePath(window.location.pathname);
      setReturnToFooter(next === "/" && pathRef.current in MARKETING_PAGES);
      setPath(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((next: string) => {
    const target = normalizePath(next);
    const comingFromFooterPage = pathRef.current in MARKETING_PAGES && target === "/";
    setReturnToFooter(comingFromFooterPage);
    if (window.location.pathname !== next) {
      window.history.pushState(null, "", next);
    }
    setPath(target);
  }, []);

  if (path === "/integrations") {
    return (
      <Suspense fallback={null}>
        <IntegrationsPage />
      </Suspense>
    );
  }

  if (path in MARKETING_PAGES) {
    return <WebMarketingPage path={path} onNavigate={navigate} />;
  }

  return (
    <Suspense fallback={null}>
      <DuskDownloadPage onNavigate={navigate} returnToFooter={returnToFooter} />
    </Suspense>
  );
}
