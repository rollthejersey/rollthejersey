import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, Pencil, ArrowUp, ArrowDown } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const defaultForm = { name: "", type: "select", options: "", is_active: true, sort_order: 0 };

const AdminFilters = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(defaultForm);

  const { data: filters = [] } = useQuery({
    queryKey: ["admin-filters"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("product_filters").select("*").order("sort_order");
      return data ?? [];
    },
  });

  const openNew = () => { setEditing(null); setForm(defaultForm); setOpen(true); };
  const openEdit = (f: any) => {
    setEditing(f);
    const opts = Array.isArray(f.options) ? f.options.join(", ") : "";
    setForm({ name: f.name, type: f.type, options: opts, is_active: f.is_active, sort_order: f.sort_order });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const optionsArr = form.options.split(",").map((s) => s.trim()).filter(Boolean);
    const payload = { name: form.name, type: form.type, options: optionsArr, is_active: form.is_active, sort_order: Number(form.sort_order) };
    if (editing) {
      const { error } = await (supabase as any).from("product_filters").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await (supabase as any).from("product_filters").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-filters"] });
  };

  const handleDelete = async (id: string) => {
    await (supabase as any).from("product_filters").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-filters"] });
  };

  const toggleActive = async (f: any) => {
    await (supabase as any).from("product_filters").update({ is_active: !f.is_active }).eq("id", f.id);
    qc.invalidateQueries({ queryKey: ["admin-filters"] });
  };

  const moveFilter = async (filter: any, dir: "up" | "down") => {
    const sorted = [...filters].sort((a: any, b: any) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((f: any) => f.id === filter.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[swapIdx];
    await Promise.all([
      (supabase as any).from("product_filters").update({ sort_order: b.sort_order }).eq("id", a.id),
      (supabase as any).from("product_filters").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    qc.invalidateQueries({ queryKey: ["admin-filters"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Filters</h1>
          <p className="text-sm text-muted-foreground">Manage product filters and attributes</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />New Filter</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide w-16">Order</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Name</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Type</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Options</th>
              <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide">Active</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filters.map((f: any, i: number) => (
              <tr key={f.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  <div className="flex flex-col gap-0.5">
                    <button onClick={() => moveFilter(f, "up")} disabled={i === 0} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3 w-3" /></button>
                    <button onClick={() => moveFilter(f, "down")} disabled={i === filters.length - 1} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3 w-3" /></button>
                  </div>
                </td>
                <td className="p-3 font-medium">{f.name}</td>
                <td className="p-3 text-muted-foreground">{f.type}</td>
                <td className="p-3 text-muted-foreground text-xs">{Array.isArray(f.options) ? f.options.join(", ") : ""}</td>
                <td className="p-3 text-center"><Switch checked={f.is_active} onCheckedChange={() => toggleActive(f)} /></td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(f)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(f.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {filters.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground text-sm">No filters yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Filter" : "New Filter"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Size" /></div>
            <div>
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="select">Select</SelectItem>
                  <SelectItem value="multi-select">Multi Select</SelectItem>
                  <SelectItem value="range">Range</SelectItem>
                  <SelectItem value="checkbox">Checkbox</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Options (comma-separated)</Label><Input value={form.options} onChange={(e) => setForm({ ...form, options: e.target.value })} placeholder="S, M, L, XL, XXL" /></div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
              <Label>Active</Label>
            </div>
            <Button type="submit">{editing ? "Update" : "Create"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminFilters;
