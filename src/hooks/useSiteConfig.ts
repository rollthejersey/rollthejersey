import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useSiteConfig = (key: string) => {
  return useQuery({
    queryKey: ["site-config", key],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_config" as any)
        .select("value")
        .eq("key", key)
        .single();
      return (data as any)?.value ?? null;
    },
  });
};
