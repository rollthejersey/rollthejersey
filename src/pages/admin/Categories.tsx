import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { useCategories } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Trash2, Pencil, ArrowUp, ArrowDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ImageUpload from "@/components/admin/ImageUpload";

const AdminCategories = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: categories = [] } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: "", slug: "", description: "", image_url: "", parent_id: "" });
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const sorted = [...categories].sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", slug: "", description: "", image_url: "", parent_id: "" });
    setOpen(true);
  };

  const openEdit = (c: any) => {
    setEditing(c);
    setForm({ name: c.name, slug: c.slug, description: c.description ?? "", image_url: c.image_url ?? "", parent_id: c.parent_id ?? "" });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      slug: form.slug,
      description: form.description || null,
      image_url: form.image_url || null,
      parent_id: form.parent_id || null,
    };
    if (editing) {
      const { error } = await supabase.from("categories").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await supabase.from("categories").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from("categories").delete().eq("id", deleteTarget.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Deleted", description: `"${deleteTarget.name}" has been removed.` });
      qc.invalidateQueries({ queryKey: ["categories"] });
    }
    setDeleteTarget(null);
  };

  const moveCategory = async (cat: any, dir: "up" | "down") => {
    const idx = sorted.findIndex((c: any) => c.id === cat.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    // Ensure unique sort_order values by re-indexing if all are same
    const allSame = sorted.every((c: any) => (c.sort_order ?? 0) === (sorted[0].sort_order ?? 0));
    if (allSame) {
      await Promise.all(sorted.map((c: any, i: number) =>
        supabase.from("categories").update({ sort_order: i } as any).eq("id", c.id)
      ));
      // Now swap the two
      await Promise.all([
        supabase.from("categories").update({ sort_order: swapIdx } as any).eq("id", sorted[idx].id),
        supabase.from("categories").update({ sort_order: idx } as any).eq("id", sorted[swapIdx].id),
      ]);
    } else {
      const a = sorted[idx];
      const b = sorted[swapIdx];
      await Promise.all([
        supabase.from("categories").update({ sort_order: (b as any).sort_order ?? 0 } as any).eq("id", a.id),
        supabase.from("categories").update({ sort_order: (a as any).sort_order ?? 0 } as any).eq("id", b.id),
      ]);
    }
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const toggleLanding = async (cat: any) => {
    const newVal = !(cat.show_on_landing ?? true);
    await supabase.from("categories").update({ show_on_landing: newVal } as any).eq("id", cat.id);
    qc.invalidateQueries({ queryKey: ["categories"] });
    toast({ title: newVal ? "Visible on landing" : "Hidden from landing" });
  };

  const getParentName = (parentId: string | null) => {
    if (!parentId) return null;
    const parent = categories.find((c: any) => c.id === parentId);
    return parent?.name ?? null;
  };

  const availableParents = categories.filter((c: any) => !editing || c.id !== editing.id);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Categories</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button onClick={openNew} size="sm"><Plus className="h-4 w-4 mr-1" /> Add Category</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit Category" : "New Category"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} required /></div>
              <div className="space-y-2"><Label>Slug</Label><Input value={`/categories/${form.slug}`} readOnly className="bg-muted" /></div>
              <div className="space-y-2">
                <Label>Parent Category</Label>
                <Select value={form.parent_id || "__none__"} onValueChange={(v) => setForm({ ...form, parent_id: v === "__none__" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="None (top-level)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None (top-level)</SelectItem>
                    {availableParents.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <ImageUpload label="Image" value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} />
              <Button type="submit" className="w-full">{editing ? "Update" : "Create"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {/* Mobile card view */}
      <div className="sm:hidden space-y-3">
        {sorted.map((c: any, idx: number) => (
          <div key={c.id} className="border border-border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">{c.name}</span>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx === 0} onClick={() => moveCategory(c, "up")}><ArrowUp className="h-3 w-3" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx === sorted.length - 1} onClick={() => moveCategory(c, "down")}><ArrowDown className="h-3 w-3" /></Button>
                <button onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDeleteTarget({ id: c.id, name: c.name })}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{getParentName(c.parent_id) || "Top-level"}</span>
              <label className="flex items-center gap-1.5"><span>Landing</span><Switch checked={c.show_on_landing ?? true} onCheckedChange={() => toggleLanding(c)} className="scale-75" /></label>
            </div>
          </div>
        ))}
        {categories.length === 0 && <p className="text-center text-muted-foreground py-6">No categories yet</p>}
      </div>

      {/* Desktop table view */}
      <div className="border border-border hidden sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide w-20">Order</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Name</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Parent</th>
               <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Slug</th>
               <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide">Landing</th>
               <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c: any, idx: number) => (
              <tr key={c.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx === 0} onClick={() => moveCategory(c, "up")}><ArrowUp className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx === sorted.length - 1} onClick={() => moveCategory(c, "down")}><ArrowDown className="h-4 w-4" /></Button>
                  </div>
                </td>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3 text-muted-foreground text-xs">{getParentName(c.parent_id) || "—"}</td>
                <td className="p-3 text-muted-foreground">/categories/{c.slug}</td>
                <td className="p-3 text-center">
                  <Switch checked={c.show_on_landing ?? true} onCheckedChange={() => toggleLanding(c)} />
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => openEdit(c)}><Pencil className="h-4 w-4 inline" /></button>
                  <button onClick={() => setDeleteTarget({ id: c.id, name: c.name })}><Trash2 className="h-4 w-4 inline text-destructive" /></button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No categories yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>"{deleteTarget?.name}"</strong>? This action cannot be undone. Products under this category will be unlinked.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminCategories;
