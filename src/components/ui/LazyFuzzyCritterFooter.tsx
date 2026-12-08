import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { FuzzyCritterFooterProps } from "./fuzzy-critter-footer";

const CritterFooterImpl = lazy(() => import("./fuzzy-critter-footer"));

export type { FuzzyCritterFooterProps };

export default function LazyFuzzyCritterFooter(props: FuzzyCritterFooterProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={sentinelRef} className={props.className}>
      {visible ? (
        <Suspense fallback={<div aria-hidden="true" className="min-h-[360px] w-full" />}>
          <CritterFooterImpl {...props} />
        </Suspense>
      ) : (
        <div aria-hidden="true" className="min-h-[360px] w-full" />
      )}
    </div>
  );
}
