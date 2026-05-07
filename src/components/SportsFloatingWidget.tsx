import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, Trophy } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSportFeed, type Sport } from "@/hooks/useSports";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const useWidgetSports = () =>
  useQuery({
    queryKey: ["sports-widget"],
    queryFn: async () => {
      const { data } = await supabase
        .from("sports" as any)
        .select("*")
        .eq("enabled", true)
        .eq("widget_enabled", true)
        .order("sort_order");
      return ((data as any) || []) as Sport[];
    },
    staleTime: 5 * 60 * 1000,
  });

const Body = ({ sport }: { sport: Sport }) => {
  const { data, isLoading } = useSportFeed(sport.slug);
  if (isLoading) return <div className="py-4 text-center text-xs text-muted-foreground">Loading…</div>;
  const items: any[] = (data?.response as any[]) || [];
  if (!items.length) return <div className="py-4 text-center text-xs text-muted-foreground">No live updates.</div>;

  if (sport.api_provider === "api-football") {
    return (
      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
        {items.slice(0, 8).map((m) => (
          <div key={m.fixture?.id} className="text-xs border-b border-border pb-1.5 last:border-0">
            <div className="flex items-center justify-between">
              <span className="truncate max-w-[40%]">{m.teams?.home?.name}</span>
              <span className="font-bold tabular-nums px-2">{m.goals?.home ?? "-"}:{m.goals?.away ?? "-"}</span>
              <span className="truncate max-w-[40%] text-right">{m.teams?.away?.name}</span>
            </div>
            <div className="text-[9px] uppercase tracking-widest text-muted-foreground">
              {m.league?.name} · {m.fixture?.status?.short}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 text-xs">
      {items.slice(0, 8).map((r, i) => (
        <div key={i} className="border-b border-border pb-1.5 last:border-0">
          <div className="font-medium truncate">{r.competition?.name || r.name}</div>
          <div className="text-muted-foreground truncate">{r.circuit?.name}</div>
        </div>
      ))}
    </div>
  );
};

const SportsFloatingWidget = () => {
  const { data: sports = [] } = useWidgetSports();
  const [closed, setClosed] = useState(() => sessionStorage.getItem("sports-widget-closed") === "1");
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    if (!active && sports.length) setActive(sports[0].slug);
  }, [sports, active]);

  if (closed || !sports.length) return null;

  const close = () => {
    sessionStorage.setItem("sports-widget-closed", "1");
    setClosed(true);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 w-[320px] max-w-[calc(100vw-2rem)] bg-background border border-border shadow-lg animate-fade-in">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/40">
        <Link to="/sports" className="flex items-center gap-2 text-xs uppercase tracking-widest font-medium">
          <Trophy className="h-3.5 w-3.5" /> Sports Updates
        </Link>
        <button onClick={close} aria-label="Close" className="p-1 hover:bg-accent">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="p-3">
        {sports.length > 1 ? (
          <Tabs value={active} onValueChange={setActive}>
            <TabsList className="w-full h-auto rounded-none bg-secondary/30">
              {sports.map((s) => (
                <TabsTrigger key={s.slug} value={s.slug} className="text-[10px] uppercase tracking-widest flex-1">
                  {s.icon} {s.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {sports.map((s) => (
              <TabsContent key={s.slug} value={s.slug} className="mt-3">
                <Body sport={s} />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <Body sport={sports[0]} />
        )}
      </div>
    </div>
  );
};

export default SportsFloatingWidget;