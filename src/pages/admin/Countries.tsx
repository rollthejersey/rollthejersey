import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import ImageUpload from "@/components/admin/ImageUpload";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface Country {
  id: string;
  name: string;
  flag_url: string | null;
}

const AdminCountries = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Country | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Country | null>(null);
  const [form, setForm] = useState({ name: "", flag_url: "" });

  const { data: countries = [], isLoading } = useQuery({
    queryKey: ["admin-countries"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("countries").select("*").order("name");
      if (error) throw error;
      return data as Country[];
    },
  });

  const openNew = () => { setEditing(null); setForm({ name: "", flag_url: "" }); setOpen(true); };
  const openEdit = (c: Country) => { setEditing(c); setForm({ name: c.name, flag_url: c.flag_url ?? "" }); setOpen(true); };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    if (editing) {
      const { error } = await (supabase as any).from("countries").update({ name: form.name, flag_url: form.flag_url || null }).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await (supabase as any).from("countries").insert({ name: form.name, flag_url: form.flag_url || null });
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    toast({ title: editing ? "Country updated!" : "Country added!" });
    qc.invalidateQueries({ queryKey: ["admin-countries"] });
    setOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await (supabase as any).from("countries").delete().eq("id", deleteTarget.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Country deleted" });
    qc.invalidateQueries({ queryKey: ["admin-countries"] });
    setDeleteTarget(null);
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Countries</h1>
          <p className="text-sm text-muted-foreground font-normal">Manage countries for product filtering</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add Country</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
             <tr className="border-b border-border bg-secondary/30">
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Flag</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Name</th>
               <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Actions</th>
             </tr>
          </thead>
          <tbody>
            {countries.length === 0 && !isLoading && (
              <tr><td colSpan={3} className="p-6 text-center text-muted-foreground">No countries yet.</td></tr>
            )}
            {countries.map((c) => (
              <tr key={c.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  {c.flag_url ? <img src={c.flag_url} alt={c.name} className="w-8 h-6 object-cover" /> : "—"}
                </td>
                <td className="p-3">{c.name}</td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(c)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(c)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Country" : "Add Country"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Country Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Bangladesh" />
            </div>
            <ImageUpload label="Flag Image" value={form.flag_url} onChange={(url) => setForm({ ...form, flag_url: url })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? "Save" : "Add Country"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this country.</AlertDialogDescription>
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

export default AdminCountries;
