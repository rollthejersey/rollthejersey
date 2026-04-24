import { useEffect, useRef } from "react";

/**
 * IntersectionObserver-based infinite scroll trigger.
 * Fires `onLoadMore` when the returned ref enters the viewport.
 * Throttled internally so rapid intersection events can't queue duplicates.
 */
export const useInfiniteScroll = (
  onLoadMore: () => void,
  options: { hasMore: boolean; rootMargin?: string; throttleMs?: number } = { hasMore: true }
) => {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const lastFireRef = useRef(0);
  const { hasMore, rootMargin = "400px", throttleMs = 250 } = options;

  useEffect(() => {
    if (!hasMore) return;
    const el = sentinelRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        const now = Date.now();
        if (now - lastFireRef.current < throttleMs) return;
        lastFireRef.current = now;
        onLoadMore();
      },
      { rootMargin, threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [onLoadMore, hasMore, rootMargin, throttleMs]);

  return sentinelRef;
};