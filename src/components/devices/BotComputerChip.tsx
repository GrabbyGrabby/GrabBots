import { Monitor, Cloud, Globe, PauseCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatBotComputerLocation } from "@/lib/devices";
import { useBotComputerRow } from "@/lib/use-devices";

export interface BotComputerChipProps {
  botId: string;
  threadId?: string;
  className?: string;
}

export function BotComputerLocationChip({ botId, threadId, className }: BotComputerChipProps) {
  const row = useBotComputerRow(botId, threadId);
  const info = formatBotComputerLocation(row);

  const icon = (() => {
    switch (info.tone) {
      case "local":
        return <Monitor size={12} className="shrink-0 text-accent" />;
      case "cloud":
        return <Cloud size={12} className="shrink-0 text-sky-500" />;
      case "paused":
        return <PauseCircle size={12} className="shrink-0 text-amber-500" />;
      case "browser":
      default:
        return <Globe size={12} className="shrink-0 text-ink-tertiary" />;
    }
  })();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium border border-hairline/40 bg-panel text-ink-secondary",
        className
      )}
      title={info.details || info.label}
    >
      {icon}
      <span className="truncate">{info.label}</span>
    </span>
  );
}
