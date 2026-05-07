import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useSports, useSportFeed, type Sport } from "@/hooks/useSports";
import SEOHead from "@/components/SEOHead";

const SportFeed = ({ sport }: { sport: Sport }) => {
  const { data, isLoading, error } = useSportFeed(sport.slug);

  if (isLoading) return <div className="py-12 text-center text-muted-foreground">Loading {sport.label}…</div>;
  if (error) return <div className="py-12 text-center text-destructive">Failed to load updates.</div>;

  const items: any[] = (data?.response as any[]) || [];

  if (!items.length) {
    return <div className="py-12 text-center text-muted-foreground">No live updates right now.</div>;
  }

  // Football fixtures shape
  if (sport.api_provider === "api-football") {
    return (
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, 30).map((m) => (
          <div key={m.fixture?.id} className="border border-border p-4 bg-background">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
              {m.league?.name} · {m.fixture?.status?.short}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                {m.teams?.home?.logo && <img src={m.teams.home.logo} alt="" className="h-6 w-6 object-contain" />}
                <span className="truncate text-sm">{m.teams?.home?.name}</span>
              </div>
              <span className="font-bold tabular-nums">{m.goals?.home ?? "-"} : {m.goals?.away ?? "-"}</span>
              <div className="flex items-center gap-2 min-w-0 justify-end">
                <span className="truncate text-sm text-right">{m.teams?.away?.name}</span>
                {m.teams?.away?.logo && <img src={m.teams.away.logo} alt="" className="h-6 w-6 object-contain" />}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Formula 1 races shape
  if (sport.api_provider === "api-formula-1") {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {items.slice(0, 20).map((r) => (
          <div key={r.id} className="border border-border p-4 bg-background">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
              Round {r.laps?.current ?? r.season} · {r.status}
            </div>
            <div className="font-medium">{r.competition?.name}</div>
            <div className="text-sm text-muted-foreground">{r.circuit?.name}</div>
            <div className="text-xs mt-2">{r.date && new Date(r.date).toLocaleString()}</div>
          </div>
        ))}
      </div>
    );
  }

  return <pre className="text-xs overflow-auto max-h-[60vh]">{JSON.stringify(items, null, 2)}</pre>;
};

const Sports = () => {
  const { data: sports = [] } = useSports();
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    if (!active && sports.length) setActive(sports[0].slug);
  }, [sports, active]);

  return (
    <div className="container mx-auto px-4 py-10 animate-fade-in">
      <SEOHead title="Sports Updates" description="Live football, Formula 1 and more sports updates." />
      <h1 className="text-3xl md:text-5xl tracking-widest uppercase mb-8">Sports Updates</h1>

      {!sports.length ? (
        <p className="text-muted-foreground">No sports configured yet.</p>
      ) : (
        <Tabs value={active} onValueChange={setActive}>
          <TabsList className="flex-wrap h-auto bg-secondary/30 rounded-none">
            {sports.map((s) => (
              <TabsTrigger key={s.slug} value={s.slug} className="uppercase tracking-widest text-xs">
                <span className="mr-2">{s.icon}</span>
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {sports.map((s) => (
            <TabsContent key={s.slug} value={s.slug} className="mt-6">
              <SportFeed sport={s} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
};

export default Sports;