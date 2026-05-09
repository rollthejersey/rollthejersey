import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SEOValue {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  canonicalUrl?: string;
}

/**
 * Realtime SEO config hook. Reads /site_config row keyed by `seo_<type>` or
 * `seo_<type>_<slug>` and subscribes to changes so the SEO Manager edits
 * apply instantly across the site (WordPress-style live updates).
 */
export const useSEOConfig = (pageType: string, pageSlug?: string) => {
  const qc = useQueryClient();
  const key = pageSlug ? `seo_${pageType}_${pageSlug}` : `seo_${pageType}`;

  const query = useQuery({
    queryKey: ["seo-config", pageType, pageSlug],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_config")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      return ((data?.value as any) || null) as SEOValue | null;
    },
    // SEO must update instantly when admin saves — no stale window.
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`seo-${key}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_config", filter: `key=eq.${key}` },
        () => qc.invalidateQueries({ queryKey: ["seo-config", pageType, pageSlug] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [key, pageType, pageSlug, qc]);

  return query;
};
