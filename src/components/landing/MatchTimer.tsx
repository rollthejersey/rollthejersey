import { useEffect, useState } from "react";
import { useFixtures, type Fixture } from "@/hooks/useFixtures";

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
    <div className="border border-border bg-background p-6 md:p-10 text-center">
      {f.league_name && (
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3">
          {f.league_logo_url && (
            <img src={f.league_logo_url} alt="" className="inline-block h-5 w-5 object-contain mr-2 align-middle" />
          )}
          {f.league_name}
        </div>
      )}
      <h3 className="text-2xl md:text-4xl uppercase tracking-widest mb-2">{f.title}</h3>
      {f.subtitle && <p className="text-muted-foreground mb-6">{f.subtitle}</p>}

      {(f.home_logo_url || f.away_logo_url || f.home_label || f.away_label) && (
        <div className="flex items-center justify-center gap-6 md:gap-12 my-6">
          <div className="flex flex-col items-center gap-2 min-w-0">
            {f.home_logo_url && <img src={f.home_logo_url} alt="" className="h-16 w-16 md:h-24 md:w-24 object-contain" />}
            {f.home_label && <span className="text-xs md:text-sm uppercase tracking-widest truncate max-w-[120px]">{f.home_label}</span>}
          </div>
          <div className="text-2xl md:text-3xl font-bold text-muted-foreground">VS</div>
          <div className="flex flex-col items-center gap-2 min-w-0">
            {f.away_logo_url && <img src={f.away_logo_url} alt="" className="h-16 w-16 md:h-24 md:w-24 object-contain" />}
            {f.away_label && <span className="text-xs md:text-sm uppercase tracking-widest truncate max-w-[120px]">{f.away_label}</span>}
          </div>
        </div>
      )}

      {!c.none && (
        <>
          <div className="grid grid-cols-4 gap-3 md:gap-8 max-w-2xl mx-auto mt-8">
            <Unit value={c.days} label="Days" large />
            <Unit value={c.hours} label="Hours" large />
            <Unit value={c.minutes} label="Minutes" large />
            <Unit value={c.seconds} label="Seconds" large />
          </div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-6">
            {f.starts_at && new Date(f.starts_at).toLocaleString()}
          </div>
        </>
      )}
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
  if (isLoading || !fixtures.length) return null;

  const featured = fixtures.find((f) => f.is_featured) ?? fixtures[0];
  const others = fixtures.filter((f) => f.id !== featured.id);

  return (
    <section className="container mx-auto px-4 py-12 md:py-16">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-5xl uppercase tracking-widest">Upcoming Matches</h2>
      </div>
      <FeaturedCountdown f={featured} />
      {others.length > 0 && (
        <div className="mt-6 grid gap-3">
          {others.map((f) => (
            <Row key={f.id} f={f} />
          ))}
        </div>
      )}
    </section>
  );
};

export default MatchTimer;