import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, Pencil } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const defaultForm = { code: "", type: "percentage", value: 0, min_order: 0, max_uses: "", is_active: true, expires_at: "" };

const AdminCoupons = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(defaultForm);

  const { data: coupons = [] } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("coupons").select("*").order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const openNew = () => { setEditing(null); setForm(defaultForm); setOpen(true); };
  const openEdit = (c: any) => {
    setEditing(c);
    setForm({ code: c.code, type: c.type, value: c.value, min_order: c.min_order || 0, max_uses: c.max_uses?.toString() || "", is_active: c.is_active, expires_at: c.expires_at ? c.expires_at.slice(0, 10) : "" });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = { code: form.code.toUpperCase(), type: form.type, value: Number(form.value), min_order: Number(form.min_order), is_active: form.is_active, max_uses: form.max_uses ? Number(form.max_uses) : null, expires_at: form.expires_at || null };
    if (editing) {
      const { error } = await (supabase as any).from("coupons").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await (supabase as any).from("coupons").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
  };

  const handleDelete = async (id: string) => {
    await (supabase as any).from("coupons").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Coupons</h1>
          <p className="text-sm text-muted-foreground">Create and manage discount coupons</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />New Coupon</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Code</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Discount</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Min Order</th>
              <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide">Uses</th>
              <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide">Active</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c: any) => (
              <tr key={c.id} className="border-b border-border last:border-0">
                <td className="p-3 font-mono font-medium">{c.code}</td>
                <td className="p-3">{c.type === "percentage" ? `${c.value}%` : `৳${c.value}`}</td>
                <td className="p-3 text-muted-foreground">৳{c.min_order}</td>
                <td className="p-3 text-center text-muted-foreground">{c.used_count}{c.max_uses ? `/${c.max_uses}` : ""}</td>
                <td className="p-3 text-center">{c.is_active ? "✓" : "—"}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground text-sm">No coupons yet. Create your first discount code.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Coupon" : "New Coupon"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div><Label>Code</Label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required placeholder="e.g. SAVE20" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Value</Label><Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} required /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Min Order (৳)</Label><Input type="number" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: Number(e.target.value) })} /></div>
              <div><Label>Max Uses (blank = unlimited)</Label><Input type="number" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} /></div>
            </div>
            <div><Label>Expires At</Label><Input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></div>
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

export default AdminCoupons;
