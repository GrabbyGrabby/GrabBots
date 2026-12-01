import { cn } from "@/lib/cn";
import { LocalAppMark } from "./LocalAppMark";

export function LocalAppThumb({
  name,
  icon,
  className,
}: {
  name: string;
  icon?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex h-28 w-full items-center justify-center overflow-hidden bg-inset/40 border-b border-hairline/30",
        className
      )}
    >
      <div className="flex flex-col items-center gap-2">
        <LocalAppMark icon={icon} name={name} size={40} className="shadow-sm" />
        <span className="text-[12px] font-medium text-ink-tertiary truncate max-w-[180px]">
          {name}
        </span>
      </div>
    </div>
  );
}
