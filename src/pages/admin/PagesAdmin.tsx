import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, Pencil, Search, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ImageUpload from "@/components/admin/ImageUpload";

const defaultForm = {
  title: "", slug: "", content: "", is_published: true,
  language: "en", status: "published",
  meta_title: "", meta_description: "", meta_keywords: "", image_url: "",
  map_embed_url: "",
};

const AdminPages = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(defaultForm);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterLang, setFilterLang] = useState("all");
  const [sortBy, setSortBy] = useState("title");

  const { data: pages = [] } = useQuery({
    queryKey: ["admin-pages"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("static_pages").select("*").order("title");
      return data ?? [];
    },
  });

  const filteredPages = pages
    .filter((p: any) => {
      if (searchQuery && !p.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      if (filterLang !== "all" && p.language !== filterLang) return false;
      return true;
    })
    .sort((a: any, b: any) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "date") return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      if (sortBy === "status") return (a.status ?? "").localeCompare(b.status ?? "");
      return 0;
    });

  const openNew = () => { setEditing(null); setForm(defaultForm); setOpen(true); };
  const openEdit = (p: any) => {
    setEditing(p);
    setForm({
      title: p.title, slug: p.slug, content: p.content || "",
      is_published: p.is_published, language: p.language ?? "en",
      status: p.status ?? "published",
      meta_title: p.meta_title ?? "", meta_description: p.meta_description ?? "",
      meta_keywords: p.meta_keywords ?? "", image_url: p.image_url ?? "",
      map_embed_url: p.map_embed_url ?? "",
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    if (!form.slug.trim()) { toast({ title: "Slug is required", variant: "destructive" }); return; }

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

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search pages..." className="pl-10" />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterLang} onValueChange={setFilterLang}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Language" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Languages</SelectItem>
            <SelectItem value="en">English</SelectItem>
            <SelectItem value="bn">Bangla</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Sort" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="title">Sort: Title</SelectItem>
            <SelectItem value="date">Sort: Date</SelectItem>
            <SelectItem value="status">Sort: Status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Title</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Slug</th>
              <th className="text-center p-3 font-medium text-xs uppercase tracking-wide">Status</th>
              <th className="text-center p-3 font-medium text-xs uppercase tracking-wide">Language</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Updated</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPages.map((p: any) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="p-3 font-medium">{p.title}</td>
                <td className="p-3 text-muted-foreground">/pages/{p.slug}</td>
                <td className="p-3 text-center">
                  <span className={`text-xs px-2 py-0.5 uppercase tracking-wide ${p.status === "published" ? "bg-green-100 text-green-800" : p.status === "draft" ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-gray-600"}`}>
                    {p.status ?? (p.is_published ? "published" : "draft")}
                  </span>
                </td>
                <td className="p-3 text-center uppercase text-xs">{p.language ?? "en"}</td>
                <td className="p-3 text-muted-foreground text-xs">{new Date(p.updated_at).toLocaleDateString()}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => window.open(`/pages/${p.slug}`, "_blank")}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredPages.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground text-sm">No pages found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Page" : "New Page"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-5">
            {/* Basic Info */}
            <section className="border border-border rounded-md p-4 space-y-4">
              <h3 className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Basic Info</h3>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Page Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
                <div><Label>Slug / URL</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required placeholder="e.g. about" /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v, is_published: v === "published" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Language</Label>
                  <Select value={form.language} onValueChange={(v) => setForm({ ...form, language: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="bn">Bangla</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end gap-2 pb-1">
                  <Switch checked={form.is_published} onCheckedChange={(v) => setForm({ ...form, is_published: v, status: v ? "published" : "draft" })} />
                  <Label>Published</Label>
                </div>
              </div>
            </section>

            {/* Content */}
            <section className="border border-border rounded-md p-4 space-y-3">
              <h3 className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Content</h3>
              <div>
                <Label>Section Title</Label>
                <Input
                  value={form.meta_title}
                  onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
                  placeholder="Optional heading shown above content"
                />
              </div>
              <div>
                <Label>Body Content</Label>
                <Textarea
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  rows={12}
                  placeholder="Write the page content here. HTML is supported."
                />
              </div>
            </section>

            {/* Page Image */}
            <section className="border border-border rounded-md p-4">
              <h3 className="text-sm font-medium uppercase tracking-widest text-muted-foreground mb-3">Page Image</h3>
              <ImageUpload value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} label="" />
            </section>

            {/* Google Maps Embed */}
            <section className="border border-border rounded-md p-4">
              <h3 className="text-sm font-medium uppercase tracking-widest text-muted-foreground mb-3">Google Maps Embed</h3>
              <div><Label>Map Embed URL</Label><Input value={form.map_embed_url} onChange={(e) => setForm({ ...form, map_embed_url: e.target.value })} placeholder="Paste Google Maps embed URL (src from iframe)" /></div>
              {form.map_embed_url && (
                <div className="mt-3 border border-border rounded overflow-hidden">
                  <iframe src={form.map_embed_url} width="100%" height="250" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Map preview" />
                </div>
              )}
            </section>

            {/* SEO Fields */}
            <section className="border border-border rounded-md p-4 space-y-3">
              <h3 className="text-sm font-medium uppercase tracking-widest text-muted-foreground">SEO</h3>
              <div><Label>Meta Description</Label><Textarea value={form.meta_description} onChange={(e) => setForm({ ...form, meta_description: e.target.value })} rows={2} placeholder="Description for search engines (max 160 chars)" /></div>
              <div><Label>Meta Keywords</Label><Input value={form.meta_keywords} onChange={(e) => setForm({ ...form, meta_keywords: e.target.value })} placeholder="keyword1, keyword2, keyword3" /></div>
              <p className="text-xs text-muted-foreground">Tip: the “Section Title” in the Content box doubles as the Meta Title.</p>
            </section>

            <Button type="submit">{editing ? "Update" : "Create"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminPages;
