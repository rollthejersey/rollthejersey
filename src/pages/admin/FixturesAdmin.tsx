import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import ImageUpload from "@/components/admin/ImageUpload";
import { Plus, Trash2, Pencil, Star } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface Team { id: string; name: string; logo_url: string | null; sport: string }
interface Fixture {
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
  starts_at: string;
  stadium: string | null;
  group_name: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

const SPORTS = [
  { v: "football", l: "Football" },
  { v: "cricket", l: "Cricket" },
  { v: "formula1", l: "Formula 1" },
  { v: "basketball", l: "Basketball" },
  { v: "other", l: "Other" },
];

const emptyForm = {
  title: "",
  subtitle: "",
  sport: "football",
  league_name: "",
  league_logo_url: "",
  home_team_id: "",
  away_team_id: "",
  home_label: "",
  away_label: "",
  home_logo_url: "",
  away_logo_url: "",
  start_date: "",
  start_time: "",
  stadium: "",
  group_name: "",
  is_featured: false,
  is_active: true,
  sort_order: 0,
};

const toDateParts = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

const FixturesAdmin = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Fixture | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Fixture | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [leaguesEnabled, setLeaguesEnabled] = useState(false);
  const [leaguesText, setLeaguesText] = useState("Upcoming Matches");
  const [fixturesEnabled, setFixturesEnabled] = useState(false);
  const [fixturesText, setFixturesText] = useState("Scores & Fixtures");
  const [activeTab, setActiveTab] = useState<"leagues" | "matches">("leagues");

  useQuery({
    queryKey: ["match_timer_heading_admin"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config").select("value").eq("key", "match_timer_heading").maybeSingle();
      const v = data?.value ?? {};
      setLeaguesEnabled(!!(v.leagues_enabled ?? v.enabled));
      setLeaguesText(v.leagues_text ?? v.text ?? "Upcoming Matches");
      setFixturesEnabled(!!v.fixtures_enabled);
      setFixturesText(v.fixtures_text ?? "Scores & Fixtures");
      return v;
    },
  });

  const saveHeading = async () => {
    const value = {
      leagues_enabled: leaguesEnabled,
      leagues_text: leaguesText,
      fixtures_enabled: fixturesEnabled,
      fixtures_text: fixturesText,
    };
    const { error } = await (supabase as any)
      .from("site_config")
      .upsert({ key: "match_timer_heading", value }, { onConflict: "key" });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Heading saved" });
    qc.invalidateQueries({ queryKey: ["site-config", "match_timer_heading"] });
  };

  const { data: fixtures = [] } = useQuery({
    queryKey: ["admin-fixtures"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("match_fixtures").select("*").order("starts_at");
      if (error) throw error;
      return data as Fixture[];
    },
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["admin-teams-fixtures"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("teams").select("*").order("name");
      if (error) throw error;
      return data as Team[];
    },
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, is_featured: activeTab === "leagues" });
    setOpen(true);
  };

  const openEdit = (f: Fixture) => {
    const parts = toDateParts(f.starts_at);
    setEditing(f);
    setForm({
      title: f.title,
      subtitle: f.subtitle ?? "",
      sport: f.sport,
      league_name: f.league_name ?? "",
      league_logo_url: f.league_logo_url ?? "",
      home_team_id: f.home_team_id ?? "",
      away_team_id: f.away_team_id ?? "",
      home_label: f.home_label ?? "",
      away_label: f.away_label ?? "",
      home_logo_url: f.home_logo_url ?? "",
      away_logo_url: f.away_logo_url ?? "",
      start_date: parts.date,
      start_time: parts.time,
      stadium: f.stadium ?? "",
      group_name: f.group_name ?? "",
      is_featured: f.is_featured,
      is_active: f.is_active,
      sort_order: f.sort_order,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    let startsAtIso: string | null = null;
    if (form.start_date && form.start_time) {
      const d = new Date(`${form.start_date}T${form.start_time}`);
      if (isNaN(d.getTime())) {
        toast({ title: "Invalid date/time", variant: "destructive" });
        return;
      }
      startsAtIso = d.toISOString();
    } else if (form.start_date) {
      const d = new Date(`${form.start_date}T00:00`);
      if (!isNaN(d.getTime())) startsAtIso = d.toISOString();
    }

    // Resolve labels/logos from team selections if provided
    const homeTeam = teams.find((t) => t.id === form.home_team_id);
    const awayTeam = teams.find((t) => t.id === form.away_team_id);

    const payload: any = {
      title: form.title || "Untitled",
      subtitle: form.subtitle || null,
      sport: form.sport,
      league_name: form.league_name || null,
      league_logo_url: form.league_logo_url || null,
      home_team_id: form.home_team_id || null,
      away_team_id: form.away_team_id || null,
      home_label: form.home_label || homeTeam?.name || null,
      away_label: form.away_label || awayTeam?.name || null,
      home_logo_url: form.home_logo_url || homeTeam?.logo_url || null,
      away_logo_url: form.away_logo_url || awayTeam?.logo_url || null,
      starts_at: startsAtIso,
      stadium: form.stadium || null,
      group_name: form.group_name || null,
      is_featured: form.is_featured,
      is_active: form.is_active,
      sort_order: form.sort_order,
    };

    const { error } = editing
      ? await (supabase as any).from("match_fixtures").update(payload).eq("id", editing.id)
      : await (supabase as any).from("match_fixtures").insert(payload);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    // If marking featured, unset other featured rows
    if (form.is_featured) {
      await (supabase as any)
        .from("match_fixtures")
        .update({ is_featured: false })
        .neq("id", editing?.id ?? "00000000-0000-0000-0000-000000000000")
        .eq("is_featured", true);
    }

    toast({ title: editing ? "Fixture updated" : "Fixture added" });
    qc.invalidateQueries({ queryKey: ["admin-fixtures"] });
    qc.invalidateQueries({ queryKey: ["fixtures-public"] });
    setOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await (supabase as any).from("match_fixtures").delete().eq("id", deleteTarget.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Fixture deleted" });
    qc.invalidateQueries({ queryKey: ["admin-fixtures"] });
    qc.invalidateQueries({ queryKey: ["fixtures-public"] });
    setDeleteTarget(null);
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Match Timer & Fixtures</h1>
          <p className="text-sm text-muted-foreground font-normal">
            Add upcoming matches with countdown timers. Fixtures auto-delete 1 hour after their start time.
          </p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add Fixture</Button>
      </div>

      <div className="border border-border p-4 mb-6 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Switch checked={leaguesEnabled} onCheckedChange={setLeaguesEnabled} />
            <span className="text-sm">Show section heading above the Leagues tab</span>
          </div>
          <Input value={leaguesText} onChange={(e) => setLeaguesText(e.target.value)} placeholder="Leagues heading text" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Switch checked={fixturesEnabled} onCheckedChange={setFixturesEnabled} />
            <span className="text-sm">Show section heading above the Matches tab</span>
          </div>
          <Input value={fixturesText} onChange={(e) => setFixturesText(e.target.value)} placeholder="Matches heading text" />
        </div>
        <Button variant="outline" onClick={saveHeading}>Save Headings</Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "leagues" | "matches")}>
        <TabsList className="rounded-none mb-4">
          <TabsTrigger value="leagues" className="rounded-none uppercase tracking-widest text-xs">Leagues</TabsTrigger>
          <TabsTrigger value="matches" className="rounded-none uppercase tracking-widest text-xs">Matches</TabsTrigger>
        </TabsList>
        {(["leagues", "matches"] as const).map((tab) => {
          const rows = fixtures.filter((f) => (tab === "leagues" ? f.is_featured : !f.is_featured));
          return (
            <TabsContent key={tab} value={tab} className="mt-0">
              <div className="border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-secondary/30">
                      <th className="text-left p-3 uppercase tracking-wide text-xs">Title</th>
                      <th className="text-left p-3 uppercase tracking-wide text-xs">Sport</th>
                      <th className="text-left p-3 uppercase tracking-wide text-xs">Starts</th>
                      <th className="text-left p-3 uppercase tracking-wide text-xs">Featured</th>
                      <th className="text-left p-3 uppercase tracking-wide text-xs">Active</th>
                      <th className="text-right p-3 uppercase tracking-wide text-xs">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 && (
                      <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No {tab === "leagues" ? "leagues" : "matches"} yet.</td></tr>
                    )}
                    {rows.map((f) => (
                      <tr key={f.id} className="border-b border-border last:border-0">
                        <td className="p-3">{f.title}</td>
                        <td className="p-3 capitalize text-muted-foreground">{f.sport}</td>
                        <td className="p-3 text-xs">{new Date(f.starts_at).toLocaleString()}</td>
                        <td className="p-3">{f.is_featured && <Star className="h-4 w-4 fill-current" />}</td>
                        <td className="p-3">{f.is_active ? "Yes" : "No"}</td>
                        <td className="p-3 text-right">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(f)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(f)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Fixture" : "Add Fixture"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2 col-span-2">
                <Label>Title</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. World Cup Final 2026" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Subtitle</Label>
                <Textarea rows={2} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Sport</Label>
                <select className="w-full border border-border bg-background px-3 py-2 text-sm" value={form.sport}
                  onChange={(e) => setForm({ ...form, sport: e.target.value, home_team_id: "", away_team_id: "" })}>
                  {SPORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Start Time (24-hour)</Label>
                <Input type="time" step={60} value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>League / Tournament Name</Label>
                <Input value={form.league_name} onChange={(e) => setForm({ ...form, league_name: e.target.value })} placeholder="e.g. FIFA World Cup 2026" />
              </div>
              <div className="space-y-2">
                <Label>Group Stage</Label>
                <Input value={form.group_name} onChange={(e) => setForm({ ...form, group_name: e.target.value })} placeholder="e.g. Group A" />
              </div>
              <div className="space-y-2">
                <Label>Stadium</Label>
                <Input value={form.stadium} onChange={(e) => setForm({ ...form, stadium: e.target.value })} placeholder="e.g. Estadio Azteca" />
              </div>
              <div className="space-y-2 col-span-2">
                <ImageUpload label="League Logo" value={form.league_logo_url} onChange={(url) => setForm({ ...form, league_logo_url: url })} />
              </div>

              <div className="space-y-2">
                <Label>Team 1 Name</Label>
                <Input placeholder="e.g. Argentina" value={form.home_label} onChange={(e) => setForm({ ...form, home_label: e.target.value })} />
                <ImageUpload label="Team 1 Logo" value={form.home_logo_url} onChange={(url) => setForm({ ...form, home_logo_url: url })} />
              </div>
              <div className="space-y-2">
                <Label>Team 2 Name</Label>
                <Input placeholder="e.g. France" value={form.away_label} onChange={(e) => setForm({ ...form, away_label: e.target.value })} />
                <ImageUpload label="Team 2 Logo" value={form.away_logo_url} onChange={(url) => setForm({ ...form, away_logo_url: url })} />
              </div>

              <div className="space-y-2">
                <Label>Sort Order</Label>
                <Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={form.is_featured} onCheckedChange={(v) => setForm({ ...form, is_featured: v })} />
                  Featured (big timer)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
                  Active
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? "Save Changes" : "Add Fixture"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the fixture.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default FixturesAdmin;