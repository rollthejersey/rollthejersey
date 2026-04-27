import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Pencil, ArrowUp, ArrowDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const platforms = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "telegram", label: "Telegram" },
  { value: "messenger", label: "Messenger" },
  { value: "discord", label: "Discord" },
  { value: "twitter", label: "X (Twitter)" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "linkedin", label: "LinkedIn" },
];

const platformIcons: Record<string, string> = {
  facebook: "https://cdn.simpleicons.org/facebook/1877F2",
  instagram: "https://cdn.simpleicons.org/instagram/E4405F",
  whatsapp: "https://cdn.simpleicons.org/whatsapp/25D366",
  telegram: "https://cdn.simpleicons.org/telegram/26A5E4",
  messenger: "https://cdn.simpleicons.org/messenger/00B2FF",
  discord: "https://cdn.simpleicons.org/discord/5865F2",
  twitter: "https://cdn.simpleicons.org/x/000000",
  youtube: "https://cdn.simpleicons.org/youtube/FF0000",
  tiktok: "https://cdn.simpleicons.org/tiktok/000000",
  linkedin: "https://cdn.simpleicons.org/linkedin/0A66C2",
};

const defaultForm = { platform: "", url: "", sort_order: "0", is_active: true };

const SocialLinksAdmin = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(defaultForm);

  const { data: links = [] } = useQuery({
    queryKey: ["admin-social-links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("social_links").select("*").order("sort_order");
      return data ?? [];
    },
  });

  const openNew = () => { setEditing(null); setForm(defaultForm); setOpen(true); };
  const openEdit = (l: any) => {
    setEditing(l);
    setForm({ platform: l.platform, url: l.url, sort_order: String(l.sort_order), is_active: l.is_active });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.platform || !form.url) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    const payload = { platform: form.platform, url: form.url, sort_order: Number(form.sort_order), is_active: form.is_active };
    if (editing) {
      const { error } = await (supabase as any).from("social_links").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await (supabase as any).from("social_links").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-social-links"] });
  };

  const handleDelete = async (id: string) => {
    await (supabase as any).from("social_links").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-social-links"] });
  };

  const moveLink = async (link: any, dir: "up" | "down") => {
    const sorted = [...links].sort((a: any, b: any) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((l: any) => l.id === link.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[swapIdx];
    await Promise.all([
      (supabase as any).from("social_links").update({ sort_order: b.sort_order }).eq("id", a.id),
      (supabase as any).from("social_links").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    qc.invalidateQueries({ queryKey: ["admin-social-links"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Social Links</h1>
          <p className="text-muted-foreground font-normal text-base">Manage your social media links shown on the website</p>
        </div>
        <Button onClick={openNew} className="text-sm"><Plus className="h-4 w-4 mr-2" />Add Link</Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide w-16">Order</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Platform</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">URL</th>
               <th className="text-center p-3 font-medium text-xs uppercase tracking-wide">Active</th>
               <th className="text-right p-3 font-medium text-xs uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {links.map((l: any, i: number) => (
              <tr key={l.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  <div className="flex flex-col gap-0.5">
                    <button onClick={() => moveLink(l, "up")} disabled={i === 0} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3 w-3" /></button>
                    <button onClick={() => moveLink(l, "down")} disabled={i === links.length - 1} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3 w-3" /></button>
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <img src={platformIcons[l.platform] ?? ""} alt={l.platform} className="h-5 w-5" />
                    <span className="font-medium capitalize">{platforms.find(p => p.value === l.platform)?.label ?? l.platform}</span>
                  </div>
                </td>
                <td className="p-3 text-muted-foreground truncate max-w-[300px]">{l.url}</td>
                <td className="p-3 text-center">{l.is_active ? "✓" : "—"}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(l.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {links.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground text-xl">No social links yet. Add one above.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Social Link" : "Add Social Link"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label>Platform</Label>
              <Select value={form.platform} onValueChange={(v) => setForm({ ...form, platform: v })}>
                <SelectTrigger><SelectValue placeholder="Select platform" /></SelectTrigger>
                <SelectContent>
                  {platforms.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      <div className="flex items-center gap-2">
                        <img src={platformIcons[p.value]} alt={p.label} className="h-4 w-4" />
                        {p.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>URL</Label>
              <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." required />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
              <Label>Active</Label>
            </div>
            <Button type="submit">{editing ? "Update" : "Add"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default SocialLinksAdmin;
