import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, GripVertical, Save } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const AdminNavigation = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [links, setLinks] = useState<{ label: string; url: string }[]>([]);
  const [headerTitle, setHeaderTitle] = useState("");
  const [headerSubtitle, setHeaderSubtitle] = useState("");

  const { data: config } = useQuery({
    queryKey: ["site-config", "nav_links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_links").single();
      return data?.value ?? [];
    },
  });

  const { data: headerConfig } = useQuery({
    queryKey: ["site-config", "nav_header"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_header").single();
      return data?.value ?? {};
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["nav-admin-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("name, slug").order("name");
      return data ?? [];
    },
  });

  const { data: pages = [] } = useQuery({
    queryKey: ["nav-admin-pages"],
    queryFn: async () => {
      const { data } = await supabase.from("static_pages").select("title, slug").eq("is_published", true).order("title");
      return data ?? [];
    },
  });

  const linkOptions = [
    { group: "Pages", items: [{ label: "Home", url: "/" }, { label: "Shop", url: "/shop" }, { label: "Cart", url: "/cart" }, { label: "Checkout", url: "/checkout" }] },
    { group: "Categories", items: categories.map((c: any) => ({ label: c.name, url: `/category/${c.slug}` })) },
    { group: "Static Pages", items: pages.map((p: any) => ({ label: p.title, url: `/pages/${p.slug}` })) },
  ];

  useEffect(() => {
    if (config) setLinks(config);
  }, [config]);

  useEffect(() => {
    if (headerConfig) {
      setHeaderTitle(headerConfig.title || "");
      setHeaderSubtitle(headerConfig.subtitle || "");
    }
  }, [headerConfig]);

  const addLink = () => setLinks([...links, { label: "", url: "" }]);
  const removeLink = (i: number) => setLinks(links.filter((_, idx) => idx !== i));
  const updateLink = (i: number, field: string, val: string) => {
    const updated = [...links];
    (updated[i] as any)[field] = val;
    setLinks(updated);
  };

  const handleSave = async () => {
    const filtered = links.filter((l) => l.label && l.url);
    const now = new Date().toISOString();

    const { error: e1 } = await (supabase as any).from("site_config").upsert(
      { key: "nav_links", value: filtered, updated_at: now },
      { onConflict: "key" }
    );
    const { error: e2 } = await (supabase as any).from("site_config").upsert(
      { key: "nav_header", value: { title: headerTitle, subtitle: headerSubtitle }, updated_at: now },
      { onConflict: "key" }
    );

    if (e1 || e2) {
      toast({ title: "Error", description: (e1 || e2).message, variant: "destructive" });
      return;
    }
    toast({ title: "Navigation saved!" });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_links"] });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_header"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Navigation</h1>
          <p className="text-sm text-muted-foreground">Manage your store navigation menu links and header</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addLink}><Plus className="h-4 w-4 mr-2" />Add Link</Button>
          <Button onClick={handleSave}><Save className="h-4 w-4 mr-2" />Save</Button>
        </div>
      </div>

      {/* Header Title & Subtitle */}
      <div className="border border-border p-4 mb-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Navbar Header (Desktop)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Title</Label>
            <Input value={headerTitle} onChange={(e) => setHeaderTitle(e.target.value)} placeholder="e.g. ROLL THE JERSEY OFFICIAL WEBSITE" />
          </div>
          <div>
            <Label className="text-xs">Subtitle</Label>
            <Input value={headerSubtitle} onChange={(e) => setHeaderSubtitle(e.target.value)} placeholder="e.g. Buy Your Dream Jersey..." />
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="border border-border divide-y divide-border">
        {links.map((link, i) => (
          <div key={i} className="p-4 flex items-center gap-4">
            <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex-1 grid grid-cols-2 gap-4">
              <div><Label className="text-xs">Label</Label><Input value={link.label} onChange={(e) => updateLink(i, "label", e.target.value)} placeholder="e.g. Football" /></div>
              <div>
                <Label className="text-xs">Link To</Label>
                <div className="flex gap-2">
                  <Select
                    value={linkOptions.some((g) => g.items.some((it) => it.url === link.url)) ? link.url : ""}
                    onValueChange={(val) => updateLink(i, "url", val)}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select page or category" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {linkOptions.map((group) =>
                        group.items.length > 0 ? (
                          <div key={group.group}>
                            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{group.group}</div>
                            {group.items.map((it) => (
                              <SelectItem key={it.url} value={it.url}>
                                {it.label} <span className="text-muted-foreground ml-2 text-xs">{it.url}</span>
                              </SelectItem>
                            ))}
                          </div>
                        ) : null
                      )}
                    </SelectContent>
                  </Select>
                  <Input
                    value={link.url}
                    onChange={(e) => updateLink(i, "url", e.target.value)}
                    placeholder="or custom URL"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => removeLink(i)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        {links.length === 0 && (
          <div className="p-6 text-center text-muted-foreground text-sm">No navigation links. Add one above.</div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminNavigation;
