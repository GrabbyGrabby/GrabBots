import { useState } from "react";
import { FolderHeart } from "lucide-react";
import type { LocalApp } from "../../../shared/local-apps";
import { useLocalApps, deleteLocalApp, renameLocalApp, pinLocalAppRev } from "@/lib/local-apps";
import { LocalAppCard } from "./LocalAppCard";
import { LocalAppView } from "./LocalAppView";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";

export function LocalAppsSection({
  onSelectApp,
}: {
  onSelectApp?: (app: LocalApp) => void;
}) {
  const { apps, refresh } = useLocalApps();
  const dispatch = useStoreDispatch();
  const bots = useStoreSelector((s) => s.bots);
  const [viewingApp, setViewingApp] = useState<LocalApp | null>(null);

  if (apps.length === 0) return null;

  const openChatForApp = (app: LocalApp) => {
    const bot = bots.find((b) => b.id === app.botId);
    if (bot && app.threadId) {
      dispatch({ type: "switchTask", botId: bot.id, threadId: app.threadId });
    } else if (bot) {
      dispatch({ type: "select", id: bot.id });
    }
  };

  return (
    <section aria-label="Local Apps" className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FolderHeart size={18} className="text-accent" />
          <h2 className="text-[17px] font-semibold text-ink">Saved Local Apps</h2>
          <span className="rounded-full bg-inset px-2 py-0.5 text-[12px] text-ink-secondary">
            {apps.length}
          </span>
        </div>
      </div>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-4">
        {apps.map((app) => (
          <LocalAppCard
            key={app.id}
            app={app}
            onOpen={() => {
              if (onSelectApp) onSelectApp(app);
              else setViewingApp(app);
            }}
            onOpenChat={app.chat ? () => openChatForApp(app) : undefined}
            onDelete={async () => {
              await deleteLocalApp(app.id);
              refresh();
            }}
            onRename={async (name) => {
              await renameLocalApp(app.id, name);
              refresh();
            }}
            onPinRev={async (rev) => {
              await pinLocalAppRev(app.id, rev);
              refresh();
            }}
          />
        ))}
      </ul>

      {viewingApp && (
        <LocalAppView app={viewingApp} onClose={() => setViewingApp(null)} />
      )}
    </section>
  );
}
