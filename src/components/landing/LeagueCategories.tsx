import { Link } from "react-router-dom";
import { useRef, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";

interface League {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  sort_order: number;
}

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
}

const LeagueCategories = () => {
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);

  const { data: leagues = [] } = useQuery({
    queryKey: ["leagues-landing"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("leagues")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data as League[];
    },
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["league-team-assignments-all"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("league_team_assignments").select("*, team:teams(*)");
      if (error) throw error;
      return data as { id: string; league_id: string; team_id: string; team: Team }[];
    },
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const { data: autoScrollSec = 0 } = useQuery({
    queryKey: ["site-config", "leagues_autoscroll"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "leagues_autoscroll")
        .maybeSingle();
      const v = (data as any)?.value?.intervalSec;
      return typeof v === "number" ? v : 0;
    },
  });

  useEffect(() => {
    if (!autoScrollSec || autoScrollSec <= 0) return;
    if (isPaused) return;
    const el = scrollRef.current;
    if (!el) return;
    const id = setInterval(() => {
      if (!el) return;
      const itemWidth = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 100;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      const next = el.scrollLeft + itemWidth >= maxScroll - 2 ? 0 : el.scrollLeft + itemWidth;
      el.scrollTo({ left: next, behavior: "smooth" });
    }, autoScrollSec * 1000);
    return () => clearInterval(id);
  }, [autoScrollSec, isPaused, leagues.length]);

  if (leagues.length === 0) return null;

  const teamsForLeague = selectedLeague
    ? assignments.filter(a => a.league_id === selectedLeague.id).map(a => a.team)
    : [];

  const handleLeagueClick = (league: League, e: React.MouseEvent) => {
    e.preventDefault();
    setSelectedLeague(league);
  };

  return (
    <section className="py-10 md:py-14">
      <div className="container mx-auto px-4">
        <div className="text-center mb-6 md:mb-8">
          <p className="uppercase tracking-[0.3em] text-muted-foreground mb-1.5 font-normal text-sm md:text-base">Browse</p>
          <h2 className="text-2xl md:text-3xl">Shop Your Favorite League</h2>
        </div>

        <div
          ref={scrollRef}
          className="flex gap-0 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 md:justify-center"
          style={{ WebkitOverflowScrolling: "touch" }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          {leagues.map((league) => (
            <button
              key={league.id}
              onClick={(e) => handleLeagueClick(league, e as any)}
              className="group flex flex-col items-center gap-2 snap-start flex-shrink-0 w-[25%] md:w-auto md:px-4 transition-transform duration-200 active:scale-95"
            >
              <div className="w-16 h-16 md:w-28 md:h-28 mx-auto rounded-full border-2 border-foreground/20 overflow-hidden transition-all duration-200 group-hover:border-foreground/40">
                {league.logo_url ? (
                  <img src={league.logo_url} alt={league.name} className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" loading="lazy" />
                ) : (
                  <div className="w-full h-full bg-muted/50 flex items-center justify-center text-muted-foreground text-xs">No Logo</div>
                )}
              </div>
              <span className="text-[9px] sm:text-[11px] md:text-sm uppercase tracking-[0.1em] font-normal text-center leading-tight text-foreground max-w-[4rem] sm:max-w-[5.75rem] md:max-w-[8rem]">{league.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Team Selection Dialog */}
      <Dialog open={!!selectedLeague} onOpenChange={(open) => !open && setSelectedLeague(null)}>
        <DialogContent className="max-w-xl">
          <div className="flex items-center justify-between mb-4">
            <DialogTitle className="text-lg font-medium uppercase tracking-wide">Shop Your Team</DialogTitle>
          </div>

          {/* League tabs */}
          <div className="flex gap-2 flex-wrap mb-4">
            {leagues.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedLeague(l)}
                className={`relative overflow-hidden px-3 py-1.5 text-xs border-2 transition-colors duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] before:absolute before:inset-0 before:bg-secondary before:origin-left before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:before:scale-x-100 ${
                  selectedLeague?.id === l.id
                    ? "border-foreground bg-secondary text-foreground before:scale-x-100"
                    : "border-muted bg-background text-foreground before:scale-x-0"
                }`}
              >
                <span className="relative z-10">{l.name}</span>
              </button>
            ))}
          </div>

          {/* Teams grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {teamsForLeague.map((team) => (
              <Link
                key={team.id}
                to={`/shop?team=${team.id}`}
                onClick={() => setSelectedLeague(null)}
                className="group flex flex-col items-center gap-3 p-3"
              >
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border-2 border-muted overflow-hidden transition-all duration-200 group-hover:border-foreground/40">
                  {team.logo_url ? (
                    <img src={team.logo_url} alt={team.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full bg-muted/50 flex items-center justify-center text-xs text-muted-foreground">—</div>
                  )}
                </div>
                <span className="text-[10px] uppercase tracking-wide text-center leading-tight font-normal">{team.name}</span>
              </Link>
            ))}
            {teamsForLeague.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground text-sm">
                No team jersey is available for this league.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default LeagueCategories;
