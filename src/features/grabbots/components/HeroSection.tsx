import { Download, Monitor, Smartphone } from "lucide-react";

export interface HeroSectionProps {
  onJumpToDownloads?: () => void;
}

export function HeroSection({ onJumpToDownloads }: HeroSectionProps) {
  return (
    <section
      aria-labelledby="grabbots-hero-title"
      className="relative overflow-hidden rounded-4xl bg-card border border-hairline/40 px-6 py-16 sm:px-10 sm:py-20 text-center"
    >
      {/* Background gradient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="h-[500px] w-[700px] rounded-full bg-gradient-to-br from-blue-500/10 via-purple-500/5 to-transparent blur-3xl" />
      </div>

      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6">
        {/* Badge */}
        <span className="inline-flex items-center gap-2 rounded-full border border-hairline/60 bg-raised/60 px-4 py-1.5 text-[11px] font-medium tracking-wide text-ink-secondary uppercase">
          Windows · Linux · Android APK · Free &amp; Open Source
        </span>

        {/* Headline */}
        <h1
          id="grabbots-hero-title"
          className="text-[52px] font-semibold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[72px] lg:text-[88px]"
        >
          GrabBots
        </h1>

        {/* Tagline */}
        <p className="max-w-xl text-[16px] leading-relaxed text-ink-secondary sm:text-[18px]">
          Your AI squad that runs on your own device — with its own PC, memory, and live chat pages.
          Download the native app and own your AI.
        </p>

        {/* CTA row */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onJumpToDownloads}
            className="ui-button ui-button-primary ui-button-pill gap-2.5 px-7 py-3 text-[14px] font-medium"
          >
            <Monitor size={15} aria-hidden="true" />
            Download for Windows
          </button>
          <button
            type="button"
            onClick={onJumpToDownloads}
            className="ui-button ui-button-pill gap-2.5 px-6 py-3 text-[14px] font-medium"
          >
            <Smartphone size={15} aria-hidden="true" />
            Android APK
          </button>
          <button
            type="button"
            onClick={onJumpToDownloads}
            className="ui-button ui-button-pill gap-2.5 px-6 py-3 text-[14px] font-medium"
          >
            <Download size={15} aria-hidden="true" />
            Linux
          </button>
        </div>

        {/* Supported platforms */}
        <p className="mt-1 text-[12px] text-ink-tertiary">
          Windows 10 &amp; 11 · Linux AppImage / .deb · Android APK · v0.1.177
        </p>
      </div>
    </section>
  );
}
