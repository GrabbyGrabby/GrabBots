import { Layout } from "lucide-react";
import { cn } from "@/lib/cn";

export function LocalAppMark({
  icon,
  name,
  className,
  size = 20,
}: {
  icon?: string;
  name: string;
  className?: string;
  size?: number;
}) {
  const initial = (name || "App").trim().charAt(0).toUpperCase();

  if (icon && (icon.startsWith("http://") || icon.startsWith("https://") || icon.startsWith("data:"))) {
    return (
      <img
        src={icon}
        alt={name}
        className={cn("rounded-lg object-cover shrink-0", className)}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent font-semibold",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.floor(size * 0.55)) }}
      aria-hidden="true"
    >
      {initial || <Layout size={Math.floor(size * 0.6)} />}
    </div>
  );
}
