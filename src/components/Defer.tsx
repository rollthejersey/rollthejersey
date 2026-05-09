import { useEffect, useRef, useState, ReactNode } from "react";

interface DeferProps {
  children: ReactNode;
  /** Approximate height (px) reserved while content isn't mounted yet, to prevent CLS. */
  minHeight?: number;
  /** IntersectionObserver rootMargin — start mounting before reaching viewport. */
  rootMargin?: string;
}

/**
 * Renders nothing (just a placeholder div) until the element scrolls near the
 * viewport. This dramatically reduces initial JS execution + paint cost on
 * the landing page, improving LCP and TBT on mobile devices.
 *
 * Once mounted, the wrapper also applies `content-visibility: auto` so the
 * browser can skip layout/paint when offscreen.
 */
const Defer = ({ children, minHeight = 400, rootMargin = "300px" }: DeferProps) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (show) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShow(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShow(true);
            obs.disconnect();
            break;
          }
        }
      },
      { rootMargin }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [show, rootMargin]);

  return (
    <div
      ref={ref}
      style={
        show
          ? { contentVisibility: "auto", containIntrinsicSize: `${minHeight}px` } as any
          : { minHeight }
      }
    >
      {show ? children : null}
    </div>
  );
};

export default Defer;
