import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AdminCustomers = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ full_name: "", phone: "" });

  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({ full_name: p.full_name ?? "", phone: p.phone ?? "" });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({ full_name: form.full_name || null, phone: form.phone || null }).eq("id", editing.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    setEditing(null);
    qc.invalidateQueries({ queryKey: ["admin-customers"] });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-6">Customers</h1>
      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Name</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Phone</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Joined</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Edit</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p: any) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="p-3">{p.full_name || "—"}</td>
                <td className="p-3 text-muted-foreground">{p.phone || "—"}</td>
                <td className="p-3 text-right text-muted-foreground">{format(new Date(p.created_at), "PP")}</td>
                <td className="p-3 text-right">
                  <button onClick={() => openEdit(p)}><Pencil className="h-4 w-4 inline" /></button>
                </td>
              </tr>
            ))}
            {profiles.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No customers yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Customer</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2"><Label>Full Name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <Button type="submit" className="w-full">Update</Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminCustomers;
