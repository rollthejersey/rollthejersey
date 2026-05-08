import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Fixture {
  id: string;
  title: string;
  subtitle: string | null;
  sport: string;
  league_name: string | null;
  league_logo_url: string | null;
  home_team_id: string | null;
  away_team_id: string | null;
  home_label: string | null;
  away_label: string | null;
  home_logo_url: string | null;
  away_logo_url: string | null;
  starts_at: string | null;
  stadium: string | null;
  group_name: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

export const useFixtures = () =>
  useQuery({
    queryKey: ["fixtures-public"],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await (supabase as any)
        .from("match_fixtures")
        .select("*")
        .eq("is_active", true)
        .or(`starts_at.is.null,starts_at.gt.${nowIso}`)
        .order("is_featured", { ascending: false })
        .order("sort_order")
        .order("starts_at", { nullsFirst: false });
      if (error) throw error;
      return (data || []) as Fixture[];
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
  });