import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useSEOConfig = (pageType: string, pageSlug?: string) => {
  return useQuery({
    queryKey: ["seo-config", pageType, pageSlug],
    queryFn: async () => {
      const key = pageSlug ? `seo_${pageType}_${pageSlug}` : `seo_${pageType}`;
      const { data } = await supabase
        .from("site_config")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      return (data?.value as any) || null;
    },
  });
};
