import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useLandingConfig = () => {
  return useQuery({
    queryKey: ["site-config", "landing-all"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("key, value")
        .in("key", [
          "landing_toggles",
          "landing_products",
          "landing_leagues",
          "landing_promos",
          "landing_deleted",
          "brand_logos",
          "landing_custom_sections",
          "landing_custom_product_sections",
          "landing_section_order",
          "landing_hero_boxes",
        ]);
      const map: Record<string, any> = {};
      (data ?? []).forEach((r: any) => {
        map[r.key] = r.value;
      });
      return {
        toggles: map.landing_toggles ?? {},
        products: map.landing_products ?? {},
        leagues: map.landing_leagues ?? null,
        promos: map.landing_promos ?? null,
        brandLogos: map.brand_logos ?? null,
        deleted: map.landing_deleted ?? [],
        customSections: map.landing_custom_sections ?? [],
        customProductSections: map.landing_custom_product_sections ?? [],
        sectionOrder: map.landing_section_order ?? null,
        heroBoxes: map.landing_hero_boxes ?? [],
      };
    },
    staleTime: 5 * 60 * 1000, // 5 min — config rarely changes, avoid re-fetch on every nav
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};
