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
    <div className="relative w-full bg-secondary text-secondary-foreground px-3 sm:px-5 md:px-10 lg:px-14 py-2.5 sm:py-3 md:py-5 lg:py-6">
      <div className="flex items-center gap-2 sm:gap-3 md:gap-6 lg:gap-8">
        {f.league_logo_url && (
          <img
            src={f.league_logo_url}
            alt=""
            className="h-9 w-9 sm:h-12 sm:w-12 md:h-16 md:w-16 lg:h-20 lg:w-20 object-contain shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm sm:text-base md:text-2xl lg:text-3xl font-bold leading-tight truncate">{f.title}</h3>
          {f.subtitle && (
            <p className="text-[10px] sm:text-xs md:text-sm lg:text-base opacity-90 mt-0.5 md:mt-1 truncate">{f.subtitle}</p>
          )}
        </div>
        {!c.none && (
          <div className="flex items-center gap-2 sm:gap-3 md:gap-6 lg:gap-8 shrink-0">
            {[
              { v: c.days, l: "Days" },
              { v: c.hours, l: "Hours" },
              { v: c.minutes, l: "Mins" },
              { v: c.seconds, l: "Secs" },
            ].map((u) => (
              <div key={u.l} className="flex flex-col items-center">
                <div className="tabular-nums font-bold leading-none text-lg sm:text-xl md:text-4xl lg:text-5xl">
                  {String(u.v).padStart(2, "0")}
                </div>
                <div className="uppercase tracking-widest text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs mt-1 opacity-70">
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

const formatTime = (iso: string | null) => {
  if (!iso) return "TBD";
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  });
};

const formatDateHeader = (iso: string | null) => {
  if (!iso) return "TBD";
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
};

const Row = ({ f }: { f: Fixture }) => {
  return (
    <div className="bg-secondary text-secondary-foreground px-3 sm:px-4 md:px-8 py-3 sm:py-4 md:py-5">
      <div className="flex items-center justify-center gap-2 sm:gap-4 md:gap-8">
        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 justify-end flex-1 min-w-0">
          <span className="truncate text-xs sm:text-sm md:text-base lg:text-lg">{f.home_label || f.title}</span>
          {f.home_logo_url && (
            <img src={f.home_logo_url} alt="" className="h-4 w-6 sm:h-5 sm:w-7 md:h-7 md:w-10 lg:h-8 lg:w-12 object-contain shrink-0" />
          )}
        </div>
        <div className="text-sm sm:text-base md:text-2xl lg:text-3xl font-bold tabular-nums shrink-0 whitespace-nowrap">
          {formatTime(f.starts_at)}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-1 min-w-0">
          {f.away_logo_url && (
            <img src={f.away_logo_url} alt="" className="h-4 w-6 sm:h-5 sm:w-7 md:h-7 md:w-10 lg:h-8 lg:w-12 object-contain shrink-0" />
          )}
          <span className="truncate text-xs sm:text-sm md:text-base lg:text-lg">{f.away_label}</span>
        </div>
      </div>
      {(f.subtitle || f.league_name) && (
        <div className="mt-2 md:mt-3 text-center text-[9px] sm:text-[10px] md:text-xs lg:text-sm uppercase tracking-wider opacity-70">
          {[f.subtitle, f.league_name].filter(Boolean).join("  -  ")}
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
      return (data?.value ?? {
        leagues_enabled: false,
        leagues_text: "",
        fixtures_enabled: false,
        fixtures_text: "",
      }) as {
        leagues_enabled?: boolean;
        leagues_text?: string;
        fixtures_enabled?: boolean;
        fixtures_text?: string;
        // legacy
        enabled?: boolean;
        text?: string;
      };
    },
    staleTime: 5 * 60 * 1000,
  });
  if (isLoading || !fixtures.length) return null;

  const featured = fixtures.find((f) => f.is_featured) ?? fixtures[0];
  const others = fixtures.filter((f) => f.id !== featured.id);

  const groups: { date: string; items: Fixture[] }[] = [];
  for (const f of others) {
    const date = formatDateHeader(f.starts_at);
    const last = groups[groups.length - 1];
    if (last && last.date === date) last.items.push(f);
    else groups.push({ date, items: [f] });
  }

  const leaguesEnabled = heading?.leagues_enabled ?? heading?.enabled ?? false;
  const leaguesText = heading?.leagues_text ?? heading?.text ?? "";
  const fixturesEnabled = heading?.fixtures_enabled ?? false;
  const fixturesText = heading?.fixtures_text ?? "";

  return (
    <section className="w-full bg-background mt-3 md:mt-4">
      {leaguesEnabled && leaguesText && (
        <div className="container mx-auto px-4 pt-6 md:pt-10 pb-3 md:pb-4 text-center">
          <h2 className="text-xl sm:text-2xl md:text-4xl lg:text-5xl uppercase tracking-widest">{leaguesText}</h2>
        </div>
      )}
      <FeaturedCountdown f={featured} />
      {others.length > 0 && (
        <div className="bg-background py-6 md:py-12">
          <div className="container mx-auto px-4">
            {fixturesEnabled && fixturesText ? (
              <h3 className="text-lg sm:text-xl md:text-3xl lg:text-4xl text-center mb-5 md:mb-8 uppercase tracking-widest">
                {fixturesText}
              </h3>
            ) : (
              <h3 className="text-lg sm:text-xl md:text-3xl lg:text-4xl text-center mb-5 md:mb-8 uppercase tracking-widest">
                Scores &amp; Fixtures
              </h3>
            )}
            <div className="space-y-4 md:space-y-6">
              {groups.map((g) => (
                <div key={g.date}>
                  <div className="text-xs sm:text-sm md:text-base lg:text-lg font-semibold mb-2 md:mb-3 px-1">{g.date}</div>
                  <div className="space-y-2 md:space-y-3">
                    {g.items.map((f) => (
                      <Row key={f.id} f={f} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default MatchTimer;