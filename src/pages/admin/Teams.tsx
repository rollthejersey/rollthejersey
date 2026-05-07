import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import ImageUpload from "@/components/admin/ImageUpload";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
  sport?: string;
}

interface League {
  id: string;
  name: string;
}

const AdminTeams = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [form, setForm] = useState({ name: "", logo_url: "", sport: "football" });
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);

  const { data: teams = [], isLoading } = useQuery({
    queryKey: ["admin-teams"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("teams").select("*").order("name");
      if (error) throw error;
      return data as Team[];
    },
  });

  const { data: leagues = [] } = useQuery({
    queryKey: ["admin-leagues"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("leagues").select("id, name").order("sort_order");
      if (error) throw error;
      return data as League[];
    },
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["admin-league-team-assignments"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("league_team_assignments").select("*");
      if (error) throw error;
      return data as { id: string; league_id: string; team_id: string }[];
    },
  });

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", logo_url: "", sport: "football" });
    setSelectedLeagues([]);
    setOpen(true);
  };

  const openEdit = (t: Team) => {
    setEditing(t);
    setForm({ name: t.name, logo_url: t.logo_url ?? "", sport: t.sport ?? "football" });
    setSelectedLeagues(assignments.filter(a => a.team_id === t.id).map(a => a.league_id));
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    let teamId: string;

    if (editing) {
      const { error } = await (supabase as any).from("teams").update({ name: form.name, logo_url: form.logo_url || null, sport: form.sport }).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      teamId = editing.id;
      // Delete old assignments
      await (supabase as any).from("league_team_assignments").delete().eq("team_id", teamId);
    } else {
      const { data, error } = await (supabase as any).from("teams").insert({ name: form.name, logo_url: form.logo_url || null, sport: form.sport }).select("id").single();
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      teamId = data.id;
    }

    // Insert league assignments
    if (selectedLeagues.length > 0) {
      await (supabase as any).from("league_team_assignments").insert(
        selectedLeagues.map(lid => ({ league_id: lid, team_id: teamId }))
      );
    }

    toast({ title: editing ? "Team updated!" : "Team added!" });
    qc.invalidateQueries({ queryKey: ["admin-teams"] });
    qc.invalidateQueries({ queryKey: ["admin-league-team-assignments"] });
    setOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await (supabase as any).from("teams").delete().eq("id", deleteTarget.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Team deleted" });
    qc.invalidateQueries({ queryKey: ["admin-teams"] });
    qc.invalidateQueries({ queryKey: ["admin-league-team-assignments"] });
    setDeleteTarget(null);
  };

  const getTeamLeagues = (teamId: string) => {
    const leagueIds = assignments.filter(a => a.team_id === teamId).map(a => a.league_id);
    return leagues.filter(l => leagueIds.includes(l.id)).map(l => l.name).join(", ");
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Teams</h1>
          <p className="text-sm text-muted-foreground font-normal">Manage teams and assign them to leagues</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add Team</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
             <tr className="border-b border-border bg-secondary/30">
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Logo</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Name</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Leagues</th>
               <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Actions</th>
             </tr>
          </thead>
          <tbody>
            {teams.length === 0 && !isLoading && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No teams yet.</td></tr>
            )}
            {teams.map((t) => (
              <tr key={t.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  {t.logo_url ? (
                    <img src={t.logo_url} alt={t.name} className="w-10 h-10 object-contain" loading="lazy" />
                  ) : <div className="w-10 h-10 bg-muted/50 flex items-center justify-center text-xs text-muted-foreground">—</div>}
                </td>
                <td className="p-3 font-normal">{t.name}</td>
                <td className="p-3 text-muted-foreground text-xs">{getTeamLeagues(t.id) || "—"}</td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(t)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Team" : "Add Team"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Team Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Arsenal" />
            </div>
            <ImageUpload label="Team Logo" value={form.logo_url} onChange={(url) => setForm({ ...form, logo_url: url })} />
            <div className="space-y-2">
              <Label>Sport</Label>
              <select
                className="w-full border border-border bg-background px-3 py-2 text-sm"
                value={form.sport}
                onChange={(e) => setForm({ ...form, sport: e.target.value })}
              >
                <option value="football">Football</option>
                <option value="cricket">Cricket</option>
                <option value="formula1">Formula 1</option>
                <option value="basketball">Basketball</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Assign to Leagues</Label>
              <div className="space-y-2 max-h-48 overflow-y-auto border border-border p-3">
                {leagues.map((l) => (
                  <label key={l.id} className="flex items-center gap-2 cursor-pointer text-sm">
                    <Checkbox
                      checked={selectedLeagues.includes(l.id)}
                      onCheckedChange={(checked) => {
                        setSelectedLeagues(prev =>
                          checked ? [...prev, l.id] : prev.filter(id => id !== l.id)
                        );
                      }}
                    />
                    <span className="font-normal">{l.name}</span>
                  </label>
                ))}
                {leagues.length === 0 && <p className="text-xs text-muted-foreground">No leagues created yet.</p>}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? "Save Changes" : "Add Team"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this team and its league assignments.</AlertDialogDescription>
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

export default AdminTeams;
