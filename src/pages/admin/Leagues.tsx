import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import ImageUpload from "@/components/admin/ImageUpload";
import { Plus, Trash2, ArrowUp, ArrowDown, Pencil } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface League {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  sort_order: number;
  is_active: boolean;
}

const AdminLeagues = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<League | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<League | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", logo_url: "" });
  const [autoScrollSec, setAutoScrollSec] = useState<number>(0);

  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "leagues_autoscroll")
        .maybeSingle();
      const v = (data as any)?.value?.intervalSec;
      if (typeof v === "number") setAutoScrollSec(v);
    })();
  }, []);

  const saveAutoScroll = async () => {
    const { error } = await (supabase as any)
      .from("site_config")
      .upsert({ key: "leagues_autoscroll", value: { intervalSec: Number(autoScrollSec) || 0 } }, { onConflict: "key" });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Auto-scroll saved" });
    qc.invalidateQueries({ queryKey: ["site-config", "leagues_autoscroll"] });
  };

  const { data: leagues = [], isLoading } = useQuery({
    queryKey: ["admin-leagues"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("leagues").select("*").order("sort_order");
      if (error) throw error;
      return data as League[];
    },
  });

  const slugify = (t: string) => t.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-");

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", slug: "", logo_url: "" });
    setOpen(true);
  };

  const openEdit = (l: League) => {
    setEditing(l);
    setForm({ name: l.name, slug: l.slug, logo_url: l.logo_url ?? "" });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    const slug = form.slug || slugify(form.name);
    if (editing) {
      const { error } = await (supabase as any).from("leagues").update({ name: form.name, slug, logo_url: form.logo_url || null }).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const maxOrder = leagues.length > 0 ? Math.max(...leagues.map(l => l.sort_order)) + 1 : 0;
      const { error } = await (supabase as any).from("leagues").insert({ name: form.name, slug, logo_url: form.logo_url || null, sort_order: maxOrder });
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    toast({ title: editing ? "League updated!" : "League added!" });
    qc.invalidateQueries({ queryKey: ["admin-leagues"] });
    setOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await (supabase as any).from("leagues").delete().eq("id", deleteTarget.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "League deleted" });
    qc.invalidateQueries({ queryKey: ["admin-leagues"] });
    setDeleteTarget(null);
  };

  const moveLeague = async (league: League, dir: "up" | "down") => {
    const sorted = [...leagues].sort((a, b) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex(l => l.id === league.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    const allSame = sorted.every(l => l.sort_order === sorted[0].sort_order);
    if (allSame) {
      await Promise.all(sorted.map((l, i) =>
        (supabase as any).from("leagues").update({ sort_order: i }).eq("id", l.id)
      ));
      await Promise.all([
        (supabase as any).from("leagues").update({ sort_order: swapIdx }).eq("id", sorted[idx].id),
        (supabase as any).from("leagues").update({ sort_order: idx }).eq("id", sorted[swapIdx].id),
      ]);
    } else {
      const a = sorted[idx];
      const b = sorted[swapIdx];
      await Promise.all([
        (supabase as any).from("leagues").update({ sort_order: b.sort_order }).eq("id", a.id),
        (supabase as any).from("leagues").update({ sort_order: a.sort_order }).eq("id", b.id),
      ]);
    }
    qc.invalidateQueries({ queryKey: ["admin-leagues"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Leagues</h1>
          <p className="text-sm text-muted-foreground font-normal">Manage leagues for products and landing page</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add League</Button>
      </div>

      <div className="border border-border p-4 mb-6 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <Label className="text-xs uppercase tracking-wide">Auto-scroll interval (seconds)</Label>
          <p className="text-xs text-muted-foreground mt-1">League buttons on the landing page auto-advance every N seconds. Set to 0 to disable.</p>
        </div>
        <Input
          type="number"
          min={0}
          step={0.5}
          value={autoScrollSec}
          onChange={(e) => setAutoScrollSec(Number(e.target.value))}
          className="sm:w-32"
        />
        <Button onClick={saveAutoScroll}>Save</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
             <tr className="border-b border-border bg-secondary/30">
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Order</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Logo</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Name</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Slug</th>
               <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Actions</th>
             </tr>
          </thead>
          <tbody>
            {leagues.length === 0 && !isLoading && (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No leagues yet. Add one to get started.</td></tr>
            )}
            {leagues.map((l, i) => (
              <tr key={l.id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors duration-150">
                <td className="p-3">
                  <div className="flex flex-col gap-0.5">
                    <button onClick={() => moveLeague(l, "up")} disabled={i === 0} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3 w-3" /></button>
                    <button onClick={() => moveLeague(l, "down")} disabled={i === leagues.length - 1} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3 w-3" /></button>
                  </div>
                </td>
                <td className="p-3">
                  {l.logo_url ? (
                    <img src={l.logo_url} alt={l.name} className="w-10 h-10 object-contain" loading="lazy" />
                  ) : (
                    <div className="w-10 h-10 bg-muted/50 flex items-center justify-center text-[10px] text-muted-foreground">—</div>
                  )}
                </td>
                <td className="p-3 font-normal">{l.name}</td>
                <td className="p-3 text-muted-foreground">/leagues/{l.slug}</td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(l)} aria-label={`Edit ${l.name}`}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(l)} aria-label={`Delete ${l.name}`}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit League" : "Add League"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>League Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: slugify(e.target.value) })} placeholder="e.g. Premier League" aria-label="League name" />
            </div>
            <div className="space-y-2">
              <Label>Slug <span className="text-muted-foreground text-xs">(auto)</span></Label>
              <Input value={`leagues/${form.slug}`} readOnly className="bg-muted/30 cursor-default" tabIndex={-1} aria-label="League slug" />
            </div>
            <ImageUpload label="League Logo" value={form.logo_url} onChange={(url) => setForm({ ...form, logo_url: url })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? "Save Changes" : "Add League"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this league. This action cannot be undone.</AlertDialogDescription>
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

export default AdminLeagues;
