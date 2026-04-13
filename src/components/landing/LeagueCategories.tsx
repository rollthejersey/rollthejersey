import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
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

  if (leagues.length === 0) return null;

  const teamsForLeague = selectedLeague
    ? assignments.filter(a => a.league_id === selectedLeague.id).map(a => a.team)
    : [];

  const handleLeagueClick = (league: League, e: React.MouseEvent) => {
    // Check if this league has teams
    const hasTeams = assignments.some(a => a.league_id === league.id);
    if (hasTeams) {
      e.preventDefault();
      setSelectedLeague(league);
    }
    // If no teams, let the Link navigate normally
  };

  return (
    <section className="py-10 md:py-14">
      <div className="container mx-auto px-4">
        <div className="text-center mb-6 md:mb-8">
          <p className="uppercase tracking-[0.3em] text-muted-foreground mb-1.5 font-normal text-xs">Browse</p>
          <h2 className="text-xl md:text-2xl">Shop Your Favorite League</h2>
        </div>

        <div
          ref={scrollRef}
          className="flex gap-5 md:gap-8 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 md:justify-center"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {leagues.map((league) => (
            <Link
              key={league.id}
              to={league.slug ? `/league/${league.slug}` : "#"}
              onClick={(e) => handleLeagueClick(league, e)}
              className="group flex flex-col items-center gap-2 snap-start shrink-0"
            >
              <div className="w-20 h-20 md:w-28 md:h-28 mx-auto rounded-full border-2 border-foreground/20 overflow-hidden transition-all duration-200 group-hover:border-foreground/40">
                {league.logo_url ? (
                  <img src={league.logo_url} alt={league.name} className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" loading="lazy" />
                ) : (
                  <div className="w-full h-full bg-muted/50 flex items-center justify-center text-muted-foreground text-xs">No Logo</div>
                )}
              </div>
              <span className="text-[9px] md:text-xs uppercase tracking-[0.1em] font-normal text-center leading-tight text-foreground max-w-[5rem] md:max-w-[7rem]">{league.name}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Team Selection Dialog */}
      <Dialog open={!!selectedLeague} onOpenChange={(open) => !open && setSelectedLeague(null)}>
        <DialogContent className="max-w-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold uppercase tracking-wide">Shop Your Team</h3>
          </div>

          {/* League tabs */}
          <div className="flex gap-2 flex-wrap mb-4">
            {leagues.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedLeague(l)}
                className={`px-3 py-1.5 text-xs border transition-colors ${
                  selectedLeague?.id === l.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground"
                }`}
              >
                {l.name}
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
                className="group flex flex-col items-center gap-2 p-2 border border-border hover:border-foreground/50 transition-colors"
              >
                {team.logo_url ? (
                  <img src={team.logo_url} alt={team.name} className="w-12 h-12 object-contain" loading="lazy" />
                ) : (
                  <div className="w-12 h-12 bg-muted/50 flex items-center justify-center text-xs text-muted-foreground">—</div>
                )}
                <span className="text-[10px] uppercase tracking-wide text-center leading-tight font-normal">{team.name}</span>
              </Link>
            ))}
            {teamsForLeague.length === 0 && (
              <div className="col-span-full text-center py-6 text-muted-foreground text-sm">
                No teams added for this league yet.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default LeagueCategories;
