import { EyeTracker } from "@/components/EyeTracker";

export interface WebDirectoryFooterProps {
  onNavigate: (path: string) => void;
}

const FOOTER_LINKS: Array<{ label: string; path: string }> = [
  { label: "whats new", path: "/whats-new" },
  { label: "contact", path: "/contact" },
  { label: "terms", path: "/terms" },
  { label: "privacy", path: "/privacy" },
  { label: "license", path: "/license" },
];

export function WebDirectoryFooter({ onNavigate }: WebDirectoryFooterProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer
      id="web-footer"
      data-grabbots-web-footer=""
      style={{
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className="border-t border-white/10 bg-[#0A0A0C] px-6 py-14 text-[#F0E7D5]"
    >
      <div className="mx-auto flex max-w-[1024px] flex-col justify-between gap-10 md:flex-row md:items-start">
        <div className="space-y-3">
          <a
            href="/"
            onClick={(e) => handleLink(e, "/")}
            className="eyt-white inline-flex items-center gap-2.5 text-[16px] font-medium tracking-tight text-white no-underline"
          >
            <EyeTracker size={26} shape="Cube" eyes="Slant" idle />
            <span>grabbots</span>
          </a>
          <p className="max-w-[260px] text-[13px] font-light leading-relaxed text-[#D4D4D8]">
            a team of ai bots that runs where you want it to.
          </p>
          <p className="text-[12px] font-light leading-relaxed text-[#A1A1AA]">
            Apache-2.0 · Built on{" "}
            <a
              href="https://mausbot.com/"
              target="_blank"
              rel="noreferrer"
              className="text-white/90 underline decoration-white/30 underline-offset-2 hover:text-[#8CE8B2]"
            >
              OpenMausBot
            </a>{" "}
            &amp;{" "}
            <a
              href="https://dusk.bot/"
              target="_blank"
              rel="noreferrer"
              className="text-white/90 underline decoration-white/30 underline-offset-2 hover:text-[#8CE8B2]"
            >
              DuskBot
            </a>
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-2.5 md:justify-end">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => handleLink(e, link.path)}
              className="rounded-full border border-white/15 bg-[#18181D] px-4 py-2 text-[13px] font-normal text-[#F0E7D5] no-underline transition-colors hover:border-white/30 hover:bg-white hover:text-[#0A0A0C]"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
