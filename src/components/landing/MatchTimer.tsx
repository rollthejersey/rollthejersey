import { useEffect, useState } from "react";
import { useFixtures, type Fixture } from "@/hooks/useFixtures";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const useCountdown = (target: string | null) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!target) return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: false, none: true };
  const diff = Math.max(0, new Date(target).getTime() - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { days, hours, minutes, seconds, ended: diff === 0, none: false };
};

const Unit = ({ value, label, large }: { value: number; label: string; large?: boolean }) => (
  <div className="flex flex-col items-center">
    <div
      className={`tabular-nums font-bold leading-none ${
        large ? "text-5xl md:text-7xl" : "text-2xl md:text-3xl"
      }`}
    >
      {String(value).padStart(2, "0")}
    </div>
    <div className={`uppercase tracking-widest text-muted-foreground mt-2 ${large ? "text-xs" : "text-[9px]"}`}>
      {label}
    </div>
  </div>
);

const FeaturedCountdown = ({ f }: { f: Fixture }) => {
  const c = useCountdown(f.starts_at);
  return (
    <div
      className="relative w-full text-white px-5 md:px-10 py-5 md:py-6"
      style={{
        background:
          "linear-gradient(90deg, hsl(0 75% 50%) 0%, hsl(330 70% 45%) 50%, hsl(280 65% 40%) 100%)",
      }}
    >
      <div className="flex items-center gap-4 md:gap-8">
        {f.league_logo_url && (
          <img
            src={f.league_logo_url}
            alt=""
            className="h-16 w-16 md:h-24 md:w-24 object-contain shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="text-xl md:text-3xl font-bold leading-tight truncate">{f.title}</h3>
          {f.subtitle && (
            <p className="text-xs md:text-sm opacity-90 mt-1 truncate">{f.subtitle}</p>
          )}
        </div>
        {!c.none && (
          <div className="flex items-center gap-4 md:gap-8 shrink-0">
            {[
              { v: c.days, l: "Days" },
              { v: c.hours, l: "Hours" },
              { v: c.minutes, l: "Mins" },
              { v: c.seconds, l: "Secs" },
            ].map((u) => (
              <div key={u.l} className="flex flex-col items-center">
                <div className="tabular-nums font-bold leading-none text-3xl md:text-5xl">
                  {String(u.v).padStart(2, "0")}
                </div>
                <div className="uppercase tracking-widest text-[9px] md:text-[10px] mt-1 opacity-80">
                  {u.l}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Row = ({ f }: { f: Fixture }) => {
  const c = useCountdown(f.starts_at);
  return (
    <div className="border border-border p-4 flex items-center gap-4 bg-background">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {f.home_logo_url && <img src={f.home_logo_url} alt="" className="h-8 w-8 object-contain shrink-0" />}
        <span className="truncate text-sm">{f.home_label || f.title}</span>
        {(f.away_logo_url || f.away_label) && (
          <>
            <span className="text-muted-foreground text-xs px-1">vs</span>
            {f.away_logo_url && <img src={f.away_logo_url} alt="" className="h-8 w-8 object-contain shrink-0" />}
            <span className="truncate text-sm">{f.away_label}</span>
          </>
        )}
      </div>
      <div className="hidden md:block text-[10px] uppercase tracking-widest text-muted-foreground">
        {f.league_name}
      </div>
      {!c.none && (
        <div className="flex items-center gap-2 shrink-0">
          <Unit value={c.days} label="D" />
          <span className="text-muted-foreground">:</span>
          <Unit value={c.hours} label="H" />
          <span className="text-muted-foreground">:</span>
          <Unit value={c.minutes} label="M" />
          <span className="text-muted-foreground">:</span>
          <Unit value={c.seconds} label="S" />
        </div>
      )}
    </div>
  );
};

const MatchTimer = () => {
  const { data: fixtures = [], isLoading } = useFixtures();
  const { data: heading } = useQuery({
    queryKey: ["site-config", "match_timer_heading"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "match_timer_heading")
        .maybeSingle();
      return (data?.value ?? { enabled: false, text: "" }) as { enabled: boolean; text: string };
    },
    staleTime: 5 * 60 * 1000,
  });
  if (isLoading || !fixtures.length) return null;

  const featured = fixtures.find((f) => f.is_featured) ?? fixtures[0];
  const others = fixtures.filter((f) => f.id !== featured.id);

  return (
    <section className="w-full">
      {heading?.enabled && heading.text && (
        <div className="container mx-auto px-4 pt-10 pb-4 text-center">
          <h2 className="text-3xl md:text-5xl uppercase tracking-widest">{heading.text}</h2>
        </div>
      )}
      <FeaturedCountdown f={featured} />
      {others.length > 0 && (
        <div className="container mx-auto px-4 mt-6 grid gap-3">
          {others.map((f) => (
            <Row key={f.id} f={f} />
          ))}
        </div>
      )}
    </section>
  );
};

export default MatchTimer;