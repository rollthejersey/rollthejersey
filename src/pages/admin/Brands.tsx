import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Pencil } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const AdminBrands = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<string | null>(null);
  const [name, setName] = useState("");

  const { data: brands = [] } = useQuery({
    queryKey: ["admin-brands"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("brand").not("brand", "is", null);
      const unique = [...new Set((data ?? []).map((p: any) => p.brand).filter(Boolean))].sort();
      return unique as string[];
    },
  });

  const openNew = () => { setEditingBrand(null); setName(""); setOpen(true); };
  const openEdit = (b: string) => { setEditingBrand(b); setName(b); setOpen(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingBrand) {
      const { error } = await supabase.from("products").update({ brand: name.trim() }).eq("brand", editingBrand);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Brand renamed!" });
    } else {
      // For new brands: we create a placeholder — update any product with null brand, or just notify
      toast({ title: "Brand noted", description: "Assign this brand to products via the Products page to see it listed." });
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-brands"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const handleDelete = async (brand: string) => {
    const { error } = await supabase.from("products").update({ brand: null }).eq("brand", brand);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    qc.invalidateQueries({ queryKey: ["admin-brands"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Brands</h1>
          <p className="text-sm text-muted-foreground">Brands are derived from products. Edit brand names across all products, or set them when creating products.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add Brand</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Brand Name</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr key={b} className="border-b border-border last:border-0">
                <td className="p-3">{b}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(b)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {brands.length === 0 && (
              <tr><td colSpan={2} className="p-6 text-center text-muted-foreground text-sm">No brands found. Add a brand when creating a product.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingBrand ? "Rename Brand" : "Add Brand"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div><Label>Brand Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
            {editingBrand && <p className="text-xs text-muted-foreground">This will update the brand name on all products with brand "{editingBrand}".</p>}
            {!editingBrand && <p className="text-xs text-muted-foreground">New brands appear once assigned to at least one product.</p>}
            <Button type="submit">{editingBrand ? "Save" : "Add Brand"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminBrands;
