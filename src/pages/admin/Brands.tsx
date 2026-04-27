import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Pencil, ArrowUp, ArrowDown } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import ImageUpload from "@/components/admin/ImageUpload";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Brand {
  id: string;
  name: string;
  logo_url: string | null;
  created_at: string;
  sort_order?: number;
}

const AdminBrands = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);

  const { data: brands = [] } = useQuery({
    queryKey: ["admin-brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("brands").select("*").order("sort_order").order("name");
      if (error) throw error;
      return data as Brand[];
    },
  });

  const openNew = () => { setEditingBrand(null); setName(""); setLogoUrl(""); setOpen(true); };
  const openEdit = (b: Brand) => { setEditingBrand(b); setName(b.name); setLogoUrl(b.logo_url ?? ""); setOpen(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingBrand) {
      const { error } = await supabase.from("brands").update({ name: name.trim(), logo_url: logoUrl || null }).eq("id", editingBrand.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      if (editingBrand.name !== name.trim()) {
        await supabase.from("products").update({ brand: name.trim() }).eq("brand", editingBrand.name);
      }
      toast({ title: "Brand updated!" });
    } else {
      const { error } = await supabase.from("brands").insert({ name: name.trim(), logo_url: logoUrl || null });
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Brand created!" });
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-brands"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await supabase.from("products").update({ brand: null }).eq("brand", deleteTarget.name);
    const { error } = await supabase.from("brands").delete().eq("id", deleteTarget.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Brand deleted" });
    setDeleteTarget(null);
    qc.invalidateQueries({ queryKey: ["admin-brands"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const moveBrand = async (brand: Brand, dir: "up" | "down") => {
    const idx = brands.findIndex((b) => b.id === brand.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= brands.length) return;

    const allSame = brands.every((b) => (b.sort_order ?? 0) === (brands[0].sort_order ?? 0));
    if (allSame) {
      await Promise.all(brands.map((b, i) =>
        supabase.from("brands").update({ sort_order: i } as any).eq("id", b.id)
      ));
      await Promise.all([
        supabase.from("brands").update({ sort_order: swapIdx } as any).eq("id", brands[idx].id),
        supabase.from("brands").update({ sort_order: idx } as any).eq("id", brands[swapIdx].id),
      ]);
    } else {
      const a = brands[idx];
      const b = brands[swapIdx];
      await Promise.all([
        supabase.from("brands").update({ sort_order: b.sort_order ?? 0 } as any).eq("id", a.id),
        supabase.from("brands").update({ sort_order: a.sort_order ?? 0 } as any).eq("id", b.id),
      ]);
    }
    qc.invalidateQueries({ queryKey: ["admin-brands"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Brands</h1>
          <p className="text-sm text-muted-foreground">Manage your store brands. Select them when creating products.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add Brand</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide w-20">Order</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Logo</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Brand Name</th>
               <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b, idx) => (
              <tr key={b.id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                <td className="p-3">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx === 0} onClick={() => moveBrand(b, "up")}><ArrowUp className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx === brands.length - 1} onClick={() => moveBrand(b, "down")}><ArrowDown className="h-4 w-4" /></Button>
                  </div>
                </td>
                <td className="p-3 w-16">
                  {b.logo_url ? (
                    <img src={b.logo_url} alt={b.name} className="h-8 w-8 object-contain" />
                  ) : (
                    <div className="h-8 w-8 bg-secondary/50 flex items-center justify-center text-xs text-muted-foreground">{b.name[0]}</div>
                  )}
                </td>
                <td className="p-3">{b.name}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(b)} aria-label={`Edit ${b.name}`}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(b)} aria-label={`Delete ${b.name}`}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {brands.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground text-sm">No brands yet. Click "Add Brand" to create one.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingBrand ? "Edit Brand" : "Add Brand"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div><Label>Brand Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
            <ImageUpload label="Brand Logo (optional)" value={logoUrl} onChange={setLogoUrl} />
            <Button type="submit">{editingBrand ? "Save" : "Add Brand"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete brand "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the brand and unassign it from all products. This cannot be undone.
            </AlertDialogDescription>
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

export default AdminBrands;
