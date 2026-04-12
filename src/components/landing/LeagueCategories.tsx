import { Link } from "react-router-dom";
import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface League {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  sort_order: number;
}

const LeagueCategories = () => {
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

  const scrollRef = useRef<HTMLDivElement>(null);

  if (leagues.length === 0) return null;

  return (
    <section className="py-10 md:py-14">
      <div className="container mx-auto px-4">
        <div className="text-center mb-6 md:mb-8">
          <p className="uppercase tracking-[0.3em] text-muted-foreground mb-1.5 font-normal text-[clamp(0.6rem,0.9vw,0.8rem)]">Browse</p>
          <h2 className="text-[clamp(1.1rem,2.5vw,2rem)]">Shop Your Favorite League</h2>
        </div>

        <div
          ref={scrollRef}
          className="flex gap-5 md:gap-8 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 md:justify-center"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {leagues.map((league) => (
            <Link
              key={league.id}
              to={league.slug ? `/category/${league.slug}` : "#"}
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
    </section>
  );
};

export default LeagueCategories;
