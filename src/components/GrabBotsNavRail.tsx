import { Cpu, FolderOpen, Home, MessageSquare, Puzzle, Settings, Zap } from "lucide-react";

import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { sameFields, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { BotAvatar } from "./Avatar";

interface RailItem {
  id: string;
  label: string;
  active: boolean;
  onClick: () => void;
  icon: typeof MessageSquare;
}

/** Outer navigation strip framing the rounded GrabBots app surface. */
export function GrabBotsNavRail() {
  const dispatch = useStoreDispatch();
  const state = useStoreSelector(
    (s) => ({
      bots: s.bots,
      selectedId: s.selectedId,
      activeView: s.activeView,
      pluginsOpen: s.pluginsOpen,
      appSettingsOpen: s.appSettingsOpen,
      appSettingsSection: s.appSettingsSection,
    }),
    sameFields,
  );
  const activeBot = state.bots.find((b) => b.id === state.selectedId) ?? state.bots[0];
  const onOverview = state.activeView === "overview" && !state.pluginsOpen && !state.appSettingsOpen;
  const onChat = state.activeView === "chat" && !state.pluginsOpen && !state.appSettingsOpen;

  const items: RailItem[] = [
    {
      id: "overview",
      label: "Overview",
      active: onOverview,
      icon: Home,
      onClick: () => dispatch({ type: "showOverview" }),
    },
    {
      id: "chat",
      label: "Squad",
      active: onChat,
      icon: MessageSquare,
      onClick: () => dispatch({ type: "showChat" }),
    },
    {
      id: "engines",
      label: t("settings.engines.title"),
      active: state.appSettingsOpen && state.appSettingsSection === "engines",
      icon: Cpu,
      onClick: () => dispatch({ type: "toggleAppSettings", open: true, section: "engines" }),
    },
    {
      id: "files",
      label: t("sidebar.nav.files"),
      active: state.activeView === "files",
      icon: FolderOpen,
      onClick: () => dispatch({ type: "showFiles" }),
    },
    {
      id: "automations",
      label: t("sidebar.nav.automations"),
      active: state.activeView === "routines",
      icon: Zap,
      onClick: () => dispatch({ type: "showRoutines", view: "list" }),
    },
    {
      id: "apps",
      label: t("sidebar.nav.apps"),
      active: state.pluginsOpen,
      icon: Puzzle,
      onClick: () => dispatch({ type: "togglePlugins", open: true }),
    },
  ];

  return (
    <nav
      data-grabbots-nav-rail=""
      aria-label="Workspace navigation"
      className="hidden w-[52px] shrink-0 flex-col items-center justify-between border-e border-edge bg-panel py-3 text-ink-secondary select-none md:flex"
    >
      <div className="flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => dispatch({ type: "showOverview" })}
          title="GrabBots Overview"
          aria-label="GrabBots Overview"
          className="mb-1 flex size-8 items-center justify-center rounded-xl transition-transform hover:scale-105 motion-reduce:transition-none"
        >
          <img src="/app-icon.svg" alt="" width={28} height={28} className="size-7 rounded-lg object-contain" />
        </button>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              title={item.label}
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex size-9 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none",
                item.active
                  ? "bg-ink text-app shadow-sm"
                  : "text-ink-secondary hover:bg-ink/[0.06] hover:text-ink",
              )}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: "toggleAppSettings", open: true, section: "general" })}
          title="Settings"
          aria-label="Settings"
          aria-pressed={state.appSettingsOpen}
          className={cn(
            "flex size-9 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none",
            state.appSettingsOpen ? "bg-raised text-ink" : "text-ink-secondary hover:bg-ink/[0.06] hover:text-ink",
          )}
        >
          <Settings size={16} aria-hidden="true" />
        </button>
        {activeBot && (
          <button
            type="button"
            onClick={() => dispatch({ type: "select", id: activeBot.id })}
            title={activeBot.name}
            aria-label={activeBot.name}
            className="flex size-9 items-center justify-center rounded-full bg-card p-0.5 ring-1 ring-hairline transition-transform hover:scale-105 motion-reduce:transition-none"
          >
            <BotAvatar bot={activeBot} size={26} state={activeBot.busy ? "working" : "idle"} motion="none" motionKey={0} />
          </button>
        )}
      </div>
    </nav>
  );
}
