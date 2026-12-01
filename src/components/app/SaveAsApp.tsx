import { useState, useCallback, useEffect } from "react";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { fetchLocalApps, savePageAsLocalApp } from "@/lib/local-apps";

export interface SaveAsAppProps {
  botId: string;
  threadId: string;
  messageId: string;
  title?: string;
  bot?: { name: string; color: any } | null;
  className?: string;
}

export function SaveAsApp({ botId, threadId, messageId, title, bot, className }: SaveAsAppProps) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let unmounted = false;
    void fetchLocalApps().then((apps) => {
      if (!unmounted) {
        const found = apps.some((a) => a.threadId === threadId && a.messageId === messageId);
        setSaved(found);
      }
    });
    return () => {
      unmounted = true;
    };
  }, [threadId, messageId]);

  const onSave = useCallback(async () => {
    if (saved || busy) return;
    setBusy(true);
    try {
      const res = await savePageAsLocalApp({ botId, threadId, messageId, title, bot });
      if (res) setSaved(true);
    } finally {
      setBusy(false);
    }
  }, [saved, busy, botId, threadId, messageId, title, bot]);

  return (
    <button
      type="button"
      onClick={onSave}
      disabled={busy || saved}
      aria-label={saved ? "Saved as app" : "Save as app"}
      title={saved ? "Saved as app" : "Save as app"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        saved
          ? "bg-accent/15 text-accent cursor-default"
          : "bg-ink/[0.06] text-ink hover:bg-ink/[0.1] active:bg-ink/[0.14]",
        className
      )}
    >
      {busy ? (
        <Loader2 size={13} className="animate-spin text-accent" />
      ) : saved ? (
        <BookmarkCheck size={13} className="text-accent" />
      ) : (
        <Bookmark size={13} className="text-ink-secondary" />
      )}
      <span>{saved ? "Saved as app" : "Save as app"}</span>
    </button>
  );
}
