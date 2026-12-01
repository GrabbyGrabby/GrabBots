import { useState } from "react";
import { Check, Copy, Eye, MessageSquare, Pin, Trash2, Edit3 } from "lucide-react";
import type { LocalApp } from "../../../shared/local-apps";
import { useCopyFeedback } from "@/lib/copy-text";
import { relativeTime } from "@/lib/memory";
import { ConfirmDialog } from "../ConfirmDialog";
import { LocalAppThumb } from "./LocalAppThumb";
import { LocalAppMark } from "./LocalAppMark";

export function LocalAppCard({
  app,
  onOpen,
  onOpenChat,
  onDelete,
  onRename,
}: {
  app: LocalApp;
  onOpen: () => void;
  onOpenChat?: () => void;
  onDelete: () => Promise<void>;
  onRename?: (newName: string) => Promise<void>;
  onPinRev?: (rev: number | null) => Promise<void>;
}) {
  const { state: copied, copy } = useCopyFeedback(
    typeof window !== "undefined" ? `${window.location.origin}/app?id=${app.id}` : app.id
  );
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(app.name);

  const pill = "inline-block rounded-full bg-inset px-2 py-0.5 text-[12px]";
  const facts = [app.bot?.name || "Local", relativeTime(app.updatedAt)].filter(Boolean).join(" · ");
  const iconBtn = "ui-icon-button shrink-0 hover:bg-raised hover:text-ink";

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  const submitRename = async () => {
    if (!draftName.trim() || draftName === app.name) {
      setEditingName(false);
      return;
    }
    await onRename?.(draftName.trim());
    setEditingName(false);
  };

  return (
    <li
      data-local-app={app.id}
      className="flex flex-col overflow-hidden rounded-2xl border border-hairline/40 bg-card transition-shadow hover:shadow-sm"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${app.name}`}
        className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <LocalAppThumb name={app.name} icon={app.icon} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <LocalAppMark icon={app.icon} name={app.name} size={18} />
            {editingName ? (
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={submitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void submitRename();
                  if (e.key === "Escape") setEditingName(false);
                }}
                autoFocus
                className="flex-1 rounded border border-accent/40 bg-inset px-1.5 py-0.5 text-[14px] font-semibold text-ink outline-none"
              />
            ) : (
              <h2
                dir="auto"
                className="truncate text-[15px] font-semibold text-ink cursor-pointer hover:underline"
                title={app.name}
                onClick={() => setEditingName(true)}
              >
                {app.name}
              </h2>
            )}
          </div>
          <p dir="auto" className="mt-1 truncate text-[13px] text-ink-secondary">
            {facts}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5 items-center">
            <span className={`${pill} text-accent font-medium`}>Local App</span>
            {app.pinnedRev !== undefined && (
              <span className={`${pill} text-ink-secondary flex items-center gap-1`}>
                <Pin size={10} /> rev {app.pinnedRev}
              </span>
            )}
            {app.versions && app.versions.length > 1 && (
              <span className={`${pill} text-ink-secondary`}>
                {app.versions.length} versions
              </span>
            )}
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          <button type="button" className="ui-button ui-button-md" onClick={onOpen}>
            <Eye size={14} aria-hidden="true" />
            Launch
          </button>

          <span className="ml-auto flex items-center">
            <button
              type="button"
              className={iconBtn}
              onClick={copy}
              aria-label="Copy app link"
              title={copied === "copied" ? "Copied" : "Copy link"}
            >
              {copied === "copied" ? <Check size={15} /> : <Copy size={15} />}
            </button>

            {onOpenChat && app.chat && (
              <button
                type="button"
                className={iconBtn}
                onClick={onOpenChat}
                aria-label="Go to chat"
                title="Go to chat"
              >
                <MessageSquare size={15} />
              </button>
            )}

            {onRename && (
              <button
                type="button"
                className={iconBtn}
                onClick={() => setEditingName(true)}
                aria-label="Rename app"
                title="Rename app"
              >
                <Edit3 size={15} />
              </button>
            )}

            <button
              type="button"
              className={`${iconBtn} hover:text-danger`}
              onClick={() => setConfirming(true)}
              aria-label={`Delete ${app.name}`}
              title="Delete app"
            >
              <Trash2 size={15} />
            </button>
          </span>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Delete "${app.name}"?`}
        body="This will remove the saved app from your local library. The chat history and generated HTML will not be erased."
        confirmLabel="Delete"
        pending={deleting}
        onCancel={() => {
          if (!deleting) setConfirming(false);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </li>
  );
}
