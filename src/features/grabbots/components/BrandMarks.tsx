import {
  ClaudeMark,
  CodexMark,
  CopilotMark,
  CursorMark,
  DeepSeekMark,
  GrokMark,
  KimiMark,
  OpenCodeMark,
  PresetProviderMark,
  QwenMark,
} from "@/components/ProviderIcons";

export function GeminiColorMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="gb-gemini-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="45%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        fill="url(#gb-gemini-grad)"
        d="M12 1.5C12.3 7.1 16.9 11.7 22.5 12C16.9 12.3 12.3 16.9 12 22.5C11.7 16.9 7.1 12.3 1.5 12C7.1 11.7 11.7 7.1 12 1.5Z"
      />
    </svg>
  );
}

export function ProviderInlineChip({
  id,
  label,
}: {
  id: "chatgpt" | "claude" | "gemini" | "grok" | "cursor" | "copilot" | "deepseek" | "kimi" | "qwen" | "opencode" | "ollama";
  label: string;
}) {
  return (
    <span
      style={{ ["--color-ink" as string]: "#141413", ["--color-panel" as string]: "#FFFFFF" }}
      className="mx-1 inline-flex items-center gap-1.5 rounded-xl border border-[#141413]/10 bg-white px-2.5 py-0.5 align-middle text-[14px] font-normal text-[#141413] shadow-2xs"
    >
      <ProviderBrandIcon id={id} size={15} />
      <span>{label}</span>
    </span>
  );
}

export function ProviderBrandIcon({
  id,
  size = 16,
}: {
  id: "chatgpt" | "claude" | "gemini" | "grok" | "cursor" | "copilot" | "deepseek" | "kimi" | "qwen" | "opencode" | "ollama";
  size?: number;
}) {
  switch (id) {
    case "chatgpt":
      return <CodexMark size={size} className="fill-[#141413]" />;
    case "claude":
      return <ClaudeMark size={size} />;
    case "gemini":
      return <GeminiColorMark size={size} />;
    case "grok":
      return <GrokMark size={size} className="fill-[#141413]" />;
    case "cursor":
      return <CursorMark size={size} className="text-[#141413]" />;
    case "copilot":
      return <CopilotMark size={size} />;
    case "deepseek":
      return <DeepSeekMark size={size} />;
    case "kimi":
      return <KimiMark size={size} />;
    case "qwen":
      return <QwenMark size={size} />;
    case "opencode":
      return <OpenCodeMark size={size} className="fill-[#141413]" />;
    case "ollama":
      return <PresetProviderMark preset="ollama" size={size} />;
  }
}

export function GmailBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M2 6.5v11c0 .83.67 1.5 1.5 1.5H6V10.7L2 7.7z" />
      <path fill="#34A853" d="M18 19h2.5c.83 0 1.5-.67 1.5-1.5v-11l-4 3z" />
      <path fill="#FBBC04" d="M18 10.7V6.5l4 3-4 3z" />
      <path fill="#EA4335" d="M6 10.7V19h0V6.5l6 4.5 6-4.5v4.2l-6 4.5z" />
      <path fill="#C5221F" d="M2 6.5c0-.96 1.07-1.52 1.85-.96L6 7.1v3.6L2 7.7z" />
      <path fill="#EA4335" d="M18 7.1l2.15-1.56C20.93 4.98 22 5.54 22 6.5v1.2l-4 3z" />
    </svg>
  );
}

export function CalendarBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="17" rx="3.5" fill="#4285F4" />
      <rect x="6" y="7" width="12" height="11" rx="1.5" fill="#FFFFFF" />
      <text x="12" y="15.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#1A73E8" fontFamily="sans-serif">
        31
      </text>
    </svg>
  );
}

export function SlackBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#E01E5A" d="M5.5 14.5a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z" />
      <path fill="#36C5F0" d="M9.5 5.5a2 2 0 1 1 2-2v2h-2zm0 1a2 2 0 1 1 0 4h-5a2 2 0 1 1 0-4h5z" />
      <path fill="#2EB67D" d="M18.5 9.5a2 2 0 1 1 2 2h-2v-2zm-1 0a2 2 0 1 1-4 0v-5a2 2 0 1 1 4 0v5z" />
      <path fill="#ECB22E" d="M14.5 18.5a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z" />
    </svg>
  );
}

export function NotionBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3.5" fill="#FFFFFF" stroke="#141413" strokeWidth="1.4" />
      <path fill="#141413" d="M7.5 17V7h2.1l4.8 6.4V7H16.5v10h-2l-4.9-6.6V17z" />
    </svg>
  );
}

export function GitHubBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#141413" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-1.93c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function LinearBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#222326" />
      <path stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" d="M5 13l6 6M4.5 9.5l10 10M7.5 6.5l10 10" />
    </svg>
  );
}

export function FigmaBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#F24E1E" d="M8.5 3h3.5v6H8.5a3 3 0 0 1 0-6Z" />
      <path fill="#FF7262" d="M12 3h3.5a3 3 0 0 1 0 6H12V3Z" />
      <path fill="#A259FF" d="M8.5 9H12v6H8.5a3 3 0 0 1 0-6Z" />
      <path fill="#1ABCFE" d="M12 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0Z" />
      <path fill="#0ACF83" d="M8.5 15H12v3a3 3 0 1 1-3.5-3Z" />
    </svg>
  );
}

export function StripeBrandIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#635BFF" />
      <path
        fill="#FFFFFF"
        d="M11.6 9.9c0-.72.6-1 1.56-1 1.4 0 3.16.42 4.56 1.18V5.9C16.2 5.3 14.7 5 13.16 5 9.48 5 7.04 6.92 7.04 10.12c0 4.98 6.86 4.18 6.86 6.32 0 .84-.74 1.12-1.76 1.12-1.52 0-3.48-.62-5.02-1.46v4.24c1.7.74 3.42 1.06 5.02 1.06 3.76 0 6.34-1.86 6.34-5.12 0-5.38-6.88-4.42-6.88-6.38Z"
      />
    </svg>
  );
}
