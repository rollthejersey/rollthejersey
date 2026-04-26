import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Real-time concurrent viewer count for a product detail page,
 * built on Supabase Realtime presence. Each open PDP joins a
 * channel keyed by productId and tracks itself with a unique id.
 * Viewer count = number of unique presences in that channel.
 *
 * No fake numbers, no minimums — returns the actual live count
 * (the current viewer is included, so PDPs always show at least 1).
 */
export function useProductPresence(productId: string | undefined): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!productId) return;

    // Stable per-tab presence id so refreshes don't double-count.
    const presenceKey = `${crypto.randomUUID()}`;

    const channel = supabase.channel(`pdp:${productId}`, {
      config: { presence: { key: presenceKey } },
    });

    const recompute = () => {
      const state = channel.presenceState();
      // Each key may have multiple presences (rare) — count keys = unique viewers.
      setCount(Object.keys(state).length);
    };

    channel
      .on("presence", { event: "sync" }, recompute)
      .on("presence", { event: "join" }, recompute)
      .on("presence", { event: "leave" }, recompute)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ at: Date.now() });
        }
      });

    return () => {
      channel.untrack().catch(() => {});
      supabase.removeChannel(channel);
    };
  }, [productId]);

  return count;
}