import { useRef } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";
import { ArrowRight, FolderOpen } from "lucide-react";

import FuzzyCritterFooter from "@/components/ui/fuzzy-critter-footer";
import { WindowDragStrip } from "@/components/DesktopCapabilities";
import { DownloadsHub } from "./DownloadsHub";
import { HeroSection } from "./HeroSection";

export interface GrabBotsOverviewPageProps {
  /** When passed, we're running in the desktop app — show workspace nav. */
  onOpenChat?: (botId?: string) => void;
  onOpenFiles?: () => void;
}

export function GrabBotsOverviewPage({ onOpenChat, onOpenFiles }: GrabBotsOverviewPageProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const jumpToDownloads = () => {
    scrollRef.current
      ?.querySelector("#grabbots-downloads-hub")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main
      data-grabbots-overview=""
      className="relative flex min-h-screen min-w-0 flex-1 flex-col bg-app text-ink"
    >
      {/* ── Header ── */}
      <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-hairline/40 bg-app/85 px-4 py-3 backdrop-blur-md sm:px-6 max-md:pl-14">
        <WindowDragStrip />
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/app-icon.svg"
            alt="GrabBots"
            width={22}
            height={22}
            className="size-[22px] shrink-0 rounded-md object-contain"
          />
          <span className="truncate text-[14px] font-semibold text-ink">GrabBots</span>
        </div>

        <nav className="flex items-center gap-2">
          {/* Desktop-app nav */}
          {onOpenFiles && (
            <button type="button" onClick={onOpenFiles} className="ui-button ui-button-sm gap-1.5">
              <FolderOpen size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Files</span>
            </button>
          )}
          {onOpenChat ? (
            <button
              type="button"
              onClick={() => onOpenChat()}
              className="ui-button ui-button-sm ui-button-primary gap-1.5"
            >
              <span>Workspace Chat</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          ) : (
            /* Web nav */
            <>
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button type="button" className="ui-button ui-button-sm">
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button type="button" className="ui-button ui-button-sm ui-button-primary">
                    Get started
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </>
          )}
        </nav>
      </header>

      {/* ── Scrollable body ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-8 sm:px-6">
          <HeroSection onJumpToDownloads={jumpToDownloads} />
          <DownloadsHub />
        </div>

        {/* Footer sits outside the max-w container so it stretches full width */}
        <FuzzyCritterFooter
          wordmark="GrabBots"
          name="GrabBots"
          tagline="Your AI squad with its own PC, memory, and live chat pages."
          copyright="© 2026 GrabBots Contributors"
          columns={[
            {
              title: "Product",
              links: [
                { label: "Overview", href: "/" },
                { label: "Download", href: "/#grabbots-downloads-hub" },
                { label: "Pair device", href: "/pair" },
              ],
            },
            {
              title: "Open Source",
              links: [
                { label: "GitHub", href: "https://github.com/GrabbyGrabby/GrabBots" },
                { label: "Releases", href: "https://github.com/GrabbyGrabby/GrabBots/releases" },
                { label: "Apache 2.0", href: "https://github.com/GrabbyGrabby/GrabBots/blob/main/LICENSE" },
              ],
            },
            {
              title: "Support",
              links: [
                { label: "Docs", href: "#" },
                { label: "Community", href: "#" },
              ],
            },
          ]}
        />
      </div>
    </main>
  );
}
