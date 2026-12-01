import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Download, Pin, PinOff } from "lucide-react";
import type { LocalApp } from "../../../shared/local-apps";
import { LocalAppMark } from "./LocalAppMark";
import { appDownloadPath, fetchAppDocument } from "@/components/app/app-api";
import { AppFrame, type AppFrameHandle } from "@/components/app/AppFrame";
import type { AppDocument } from "../../../shared/app";
import { saveToDevice } from "@/lib/save-to-device";
import { pinLocalAppRev } from "@/lib/local-apps";

export function LocalAppView({
  app,
  onClose,
}: {
  app: LocalApp;
  onClose: () => void;
}) {
  const [doc, setDoc] = useState<AppDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeRev, setActiveRev] = useState<number>(app.pinnedRev ?? app.rev);
  const [pinned, setPinned] = useState(app.pinnedRev !== undefined);
  const frameHandle = useRef<AppFrameHandle | null>(null);

  useEffect(() => {
    let unmounted = false;
    setLoading(true);
    void fetchAppDocument(app.threadId, app.messageId, undefined, activeRev)
      .then((d) => {
        if (!unmounted) {
          setDoc(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!unmounted) setLoading(false);
      });
    return () => {
      unmounted = true;
    };
  }, [app.threadId, app.messageId, activeRev]);

  const onExportHtml = async () => {
    try {
      const url = appDownloadPath(app.threadId, app.messageId, activeRev);
      if (url.startsWith("data:")) {
        const comma = url.indexOf(",");
        const html = decodeURIComponent(url.slice(comma + 1));
        await saveToDevice(new File([html], `${app.name}.html`, { type: "text/html" }));
        return;
      }
      const res = await fetch(url);
      const blob = await res.blob();
      await saveToDevice(new File([blob], `${app.name}.html`, { type: "text/html" }));
    } catch {}
  };

  const togglePin = async () => {
    const nextPin = pinned ? null : activeRev;
    await pinLocalAppRev(app.id, nextPin);
    setPinned(!pinned);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-panel">
      <header className="flex h-14 items-center justify-between border-b border-hairline/40 px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="ui-icon-button hover:bg-raised"
            aria-label="Back to apps"
          >
            <ArrowLeft size={18} />
          </button>
          <LocalAppMark icon={app.icon} name={app.name} size={28} />
          <div>
            <h1 className="text-[15px] font-semibold text-ink leading-tight">{app.name}</h1>
            <p className="text-[12px] text-ink-secondary">
              Version {activeRev} {pinned && "(Pinned)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {app.versions && app.versions.length > 1 && (
            <select
              value={activeRev}
              onChange={(e) => setActiveRev(Number(e.target.value))}
              className="rounded-lg border border-hairline/40 bg-inset px-2 py-1 text-[13px] text-ink outline-none"
            >
              {app.versions.map((v) => (
                <option key={v.rev} value={v.rev}>
                  rev {v.rev}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className="ui-button ui-button-md"
            onClick={togglePin}
            title={pinned ? "Unpin revision" : "Pin current revision"}
          >
            {pinned ? <PinOff size={14} /> : <Pin size={14} />}
            {pinned ? "Pinned" : "Pin"}
          </button>

          <button
            type="button"
            className="ui-button ui-button-md"
            onClick={onExportHtml}
            title="Export HTML"
          >
            <Download size={14} />
            Export HTML
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 bg-app">
        {loading ? (
          <div className="flex h-full items-center justify-center text-ink-secondary text-[14px]">
            Loading application...
          </div>
        ) : doc ? (
          <AppFrame
            doc={doc}
            botId={app.botId}
            threadId={app.threadId}
            title={app.name}
            height={600}
            handle={frameHandle}
            onHeight={() => {}}
            onProblem={() => {}}
            onTeardownRequested={() => {}}
            fill
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-secondary text-[14px]">
            Could not render application document.
          </div>
        )}
      </div>
    </div>
  );
}
