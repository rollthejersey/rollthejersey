import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, Pencil } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const defaultForm = { title: "", slug: "", content: "", is_published: true };

const AdminPages = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(defaultForm);

  const { data: pages = [] } = useQuery({
    queryKey: ["admin-pages"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("static_pages").select("*").order("title");
      return data ?? [];
    },
  });

  const openNew = () => { setEditing(null); setForm(defaultForm); setOpen(true); };
  const openEdit = (p: any) => {
    setEditing(p);
    setForm({ title: p.title, slug: p.slug, content: p.content || "", is_published: p.is_published });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, updated_at: new Date().toISOString() };
    if (editing) {
      const { error } = await (supabase as any).from("static_pages").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await (supabase as any).from("static_pages").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-pages"] });
  };

  const handleDelete = async (id: string) => {
    await (supabase as any).from("static_pages").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-pages"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Pages</h1>
          <p className="text-sm text-muted-foreground">Manage static pages like About, Contact, and FAQ</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />New Page</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Title</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Slug</th>
              <th className="text-center p-3 font-medium text-xs uppercase tracking-wide">Published</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p: any) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="p-3 font-medium">{p.title}</td>
                <td className="p-3 text-muted-foreground">/pages/{p.slug}</td>
                <td className="p-3 text-center">{p.is_published ? "✓" : "—"}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {pages.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground text-sm">No pages yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? "Edit Page" : "New Page"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
              <div><Label>Slug</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required placeholder="e.g. about" /></div>
            </div>
            <div><Label>Content</Label><Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={10} /></div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_published} onCheckedChange={(v) => setForm({ ...form, is_published: v })} />
              <Label>Published</Label>
            </div>
            <Button type="submit">{editing ? "Update" : "Create"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminPages;
