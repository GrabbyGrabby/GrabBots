import { useCallback, useEffect, useRef, useState } from "react";
import type { LocalApp, LocalAppsList } from "../../shared/local-apps";
import { api } from "@/state/api";
import { isLocalPcHost } from "./host-environment";
import { getLocalAppPage, type StoredAppPage } from "./web-chat";

const LOCAL_STORAGE_APPS_KEY = "grabbots:saved-local-apps";

function readStoredLocalApps(): LocalApp[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_APPS_KEY);
    return raw ? (JSON.parse(raw) as LocalApp[]) : [];
  } catch {
    return [];
  }
}

function writeStoredLocalApps(apps: LocalApp[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_APPS_KEY, JSON.stringify(apps));
  } catch {}
}

export function saveAppLocally(app: LocalApp): void {
  const current = readStoredLocalApps();
  const existingIndex = current.findIndex((item) => item.id === app.id);
  if (existingIndex >= 0) {
    current[existingIndex] = app;
  } else {
    current.unshift(app);
  }
  writeStoredLocalApps(current);
}

export function removeAppLocally(appId: string): void {
  const current = readStoredLocalApps();
  writeStoredLocalApps(current.filter((item) => item.id !== appId));
}

export function convertStoredPageToLocalApp(page: StoredAppPage, bot?: { name: string; color: any } | null): LocalApp {
  const hashId = "la_" + (page.appId || `${page.threadId}_${page.messageId}`).replace(/[^A-Za-z0-9_-]/g, "").padEnd(16, "0").slice(0, 16);
  return {
    id: hashId,
    name: page.title || "Untitled App",
    botId: bot ? "local-bot" : "",
    bot: bot ?? null,
    threadId: page.threadId,
    messageId: page.messageId,
    versions: (page.revs || []).map((_, i) => ({ rev: i, at: page.updatedAt || Date.now() })),
    rev: page.rev ?? 0,
    pinnedRev: undefined,
    createdAt: page.updatedAt || Date.now(),
    updatedAt: page.updatedAt || Date.now(),
    manifest: {
      name: page.title || "Untitled App",
    },
    chat: Boolean(page.threadId),
  };
}

export async function fetchLocalApps(): Promise<LocalApp[]> {
  if (isLocalPcHost()) {
    try {
      const response = await api<LocalAppsList>("/api/local-apps");
      if (response && Array.isArray(response.apps)) {
        return response.apps;
      }
    } catch {
      // Fall through to local storage if endpoint unavailable
    }
  }
  return readStoredLocalApps();
}

export async function savePageAsLocalApp(params: {
  botId: string;
  threadId: string;
  messageId: string;
  title?: string;
  bot?: { name: string; color: any } | null;
}): Promise<LocalApp | null> {
  if (isLocalPcHost()) {
    try {
      const res = await api<{ app: LocalApp }>("/api/local-apps", {
        method: "POST",
        body: JSON.stringify({
          botId: params.botId,
          threadId: params.threadId,
          messageId: params.messageId,
        }),
      });
      if (res?.app) {
        saveAppLocally(res.app);
        return res.app;
      }
    } catch {
      // Fall through for web / worker mode
    }
  }

  const storedPage = getLocalAppPage(params.threadId, params.messageId);
  const localApp: LocalApp = storedPage
    ? convertStoredPageToLocalApp(storedPage, params.bot)
    : {
        id: `la_${params.threadId.slice(0, 8)}_${params.messageId.slice(0, 7)}`.padEnd(19, "x"),
        name: params.title || "Saved App",
        botId: params.botId,
        bot: params.bot ?? null,
        threadId: params.threadId,
        messageId: params.messageId,
        versions: [{ rev: 0, at: Date.now() }],
        rev: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        manifest: { name: params.title || "Saved App" },
        chat: true,
      };

  saveAppLocally(localApp);
  return localApp;
}

export async function deleteLocalApp(id: string): Promise<boolean> {
  if (isLocalPcHost()) {
    try {
      await api(`/api/local-apps/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      // Remove locally regardless
    }
  }
  removeAppLocally(id);
  return true;
}

export async function renameLocalApp(id: string, name: string): Promise<LocalApp | null> {
  if (isLocalPcHost()) {
    try {
      const res = await api<{ app: LocalApp }>(`/api/local-apps/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      if (res?.app) {
        saveAppLocally(res.app);
        return res.app;
      }
    } catch {}
  }
  const apps = readStoredLocalApps();
  const target = apps.find((app) => app.id === id);
  if (target) {
    target.name = name;
    target.updatedAt = Date.now();
    writeStoredLocalApps(apps);
    return target;
  }
  return null;
}

export async function pinLocalAppRev(id: string, pinnedRev: number | null): Promise<LocalApp | null> {
  if (isLocalPcHost()) {
    try {
      const res = await api<{ app: LocalApp }>(`/api/local-apps/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ pinnedRev }),
      });
      if (res?.app) {
        saveAppLocally(res.app);
        return res.app;
      }
    } catch {}
  }
  const apps = readStoredLocalApps();
  const target = apps.find((app) => app.id === id);
  if (target) {
    target.pinnedRev = pinnedRev === null ? undefined : pinnedRev;
    target.updatedAt = Date.now();
    writeStoredLocalApps(apps);
    return target;
  }
  return null;
}

export function useLocalApps(): {
  phase: "loading" | "ready";
  apps: LocalApp[];
  refresh(): void;
} {
  const [phase, setPhase] = useState<"loading" | "ready">("loading");
  const [apps, setApps] = useState<LocalApp[]>(() => readStoredLocalApps());
  const active = useRef(true);

  const refresh = useCallback(() => {
    void fetchLocalApps().then((list) => {
      if (active.current) {
        setApps(list);
        setPhase("ready");
      }
    });
  }, []);

  useEffect(() => {
    active.current = true;
    refresh();
    return () => {
      active.current = false;
    };
  }, [refresh]);

  return { phase, apps, refresh };
}
