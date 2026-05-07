import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Sport = {
  id: string;
  slug: string;
  name: string;
  label: string;
  api_provider: string;
  api_host: string;
  default_endpoint: string;
  default_params: Record<string, string>;
  icon: string | null;
  enabled: boolean;
  widget_enabled: boolean;
  sort_order: number;
};

export const useSports = () =>
  useQuery({
    queryKey: ["sports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sports" as any)
        .select("*")
        .eq("enabled", true)
        .order("sort_order");
      if (error) throw error;
      return (data || []) as unknown as Sport[];
    },
    staleTime: 5 * 60 * 1000,
  });

const PROJECT_REF = "efubffrsnjeiqttqxlfd";

export const fetchSportUpdates = async (
  slug: string,
  endpoint?: string,
  params: Record<string, string> = {},
) => {
  const qs = new URLSearchParams({ sport: slug, ...params });
  if (endpoint) qs.set("endpoint", endpoint);
  const res = await fetch(
    `https://${PROJECT_REF}.supabase.co/functions/v1/sports-updates?${qs.toString()}`,
    { headers: { "Content-Type": "application/json" } },
  );
  return res.json();
};

export const useSportFeed = (slug: string | undefined, enabled = true) =>
  useQuery({
    queryKey: ["sport-feed", slug],
    enabled: !!slug && enabled,
    queryFn: () => fetchSportUpdates(slug!),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });