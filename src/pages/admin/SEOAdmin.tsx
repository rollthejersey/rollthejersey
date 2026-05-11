import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Save, Globe, Activity, RefreshCw, Download } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import SEODiagnostics from "@/components/admin/SEODiagnostics";

interface SEOEntry {
  key: string;
  label: string;
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
  canonicalUrl: string;
}

const defaultPages: { key: string; label: string }[] = [
  { key: "seo_home", label: "Home Page" },
  { key: "seo_shop", label: "Shop Page" },
  { key: "seo_faq", label: "FAQ Page" },
  { key: "seo_contact", label: "Contact Page" },
  { key: "seo_blog", label: "Blog Index" },
];

const SITE_BASE = "https://www.rollthejersey.com";

/**
 * Derive the canonical URL automatically from the SEO entry key.
 * Each key encodes the route, so we can build the full canonical URL
 * without asking the admin to type it.
 */
const deriveCanonical = (key: string): string => {
  const staticMap: Record<string, string> = {
    seo_home: "/",
    seo_shop: "/shop",
    seo_faq: "/faq",
    seo_contact: "/contact",
    seo_blog: "/blog",
  };
  if (staticMap[key]) return `${SITE_BASE}${staticMap[key]}`;

  // seo_<type>_<slug...>
  const m = key.match(/^seo_([a-z]+)_(.+)$/);
  if (!m) return "";
  const [, type, slug] = m;
  const routeMap: Record<string, string> = {
    product: "/product",
    category: "/category",
    league: "/league",
    page: "/pages",
    blog: "/blog",
  };
  const base = routeMap[type];
  if (!base) return "";
  return `${SITE_BASE}${base}/${slug}`;
};

const SEOAdmin = () => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState("pages");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<SEOEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const SITEMAP_FN = "https://efubffrsnjeiqttqxlfd.supabase.co/functions/v1/sitemap";
  const SITEMAP_FILES: { name: string; type?: string }[] = [
    { name: "sitemap.xml" },
    { name: "sitemap-static.xml", type: "static" },
    { name: "sitemap-products.xml", type: "products" },
    { name: "sitemap-categories.xml", type: "categories" },
    { name: "sitemap-leagues.xml", type: "leagues" },
    { name: "sitemap-pages.xml", type: "pages" },
    { name: "sitemap-blog.xml", type: "blog" },
  ];

  const regenerateSitemaps = async () => {
    setRegenerating(true);
    try {
      for (const f of SITEMAP_FILES) {
        const url = f.type ? `${SITEMAP_FN}?type=${f.type}` : SITEMAP_FN;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed ${f.name}`);
        const xml = await res.text();
        const blob = new Blob([xml], { type: "application/xml" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = f.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        await new Promise((r) => setTimeout(r, 250));
      }
      toast({
        title: "Sitemaps regenerated",
        description: "7 fresh files downloaded. Replace the matching files in /public/ and republish.",
      });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Failed to regenerate", variant: "destructive" });
    } finally {
      setRegenerating(false);
    }
  };

  // Load all SEO configs
  const { data: seoConfigs = {} } = useQuery({
    queryKey: ["admin-seo-configs"],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_config")
        .select("key, value")
        .like("key", "seo_%");
      const map: Record<string, any> = {};
      data?.forEach((d) => { map[d.key] = d.value; });
      return map;
    },
  });

  // Load products for product SEO
  const { data: products = [] } = useQuery({
    queryKey: ["admin-products-seo"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("id, name, slug").order("name");
      return data || [];
    },
  });

  // Load categories
  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories-seo"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("id, name, slug").order("name");
      return data || [];
    },
  });

  // Load leagues
  const { data: leagues = [] } = useQuery({
    queryKey: ["admin-leagues-seo"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("leagues").select("id, name, slug").order("name");
      return data || [];
    },
  });

  // Load static pages
  const { data: staticPages = [] } = useQuery({
    queryKey: ["admin-static-pages-seo"],
    queryFn: async () => {
      const { data } = await supabase.from("static_pages").select("id, title, slug").order("title");
      return data || [];
    },
  });

  // Load blog posts
  const { data: blogPosts = [] } = useQuery({
    queryKey: ["admin-blog-posts-seo"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("blog_posts").select("id, title, slug").order("title");
      return data || [];
    },
  });

  const openEdit = (key: string, label: string) => {
    const existing = seoConfigs[key] as any;
    const autoCanonical = deriveCanonical(key);
    setEditing({
      key,
      label,
      title: existing?.title || "",
      description: existing?.description || "",
      keywords: existing?.keywords || "",
      ogImage: existing?.ogImage || "",
      canonicalUrl: existing?.canonicalUrl || autoCanonical,
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    const value = {
      title: editing.title,
      description: editing.description,
      keywords: editing.keywords,
      ogImage: editing.ogImage,
      canonicalUrl: editing.canonicalUrl,
    };
    const { error } = await supabase.from("site_config").upsert(
      { key: editing.key, value: value as any },
      { onConflict: "key" }
    );
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Saved", description: `SEO for "${editing.label}" updated.` });
      qc.invalidateQueries({ queryKey: ["admin-seo-configs"] });
      qc.invalidateQueries({ queryKey: ["seo-config"] });
      setEditing(null);
    }
  };

  const filterItems = (items: { name?: string; title?: string; slug: string }[]) =>
    items.filter((i) => {
      const name = (i.name || i.title || "").toLowerCase();
      return name.includes(search.toLowerCase()) || i.slug.includes(search.toLowerCase());
    });

  const SEOList = ({
    items,
    keyPrefix,
  }: {
    items: { name?: string; title?: string; slug: string }[];
    keyPrefix: string;
  }) => (
    <div className="space-y-1">
      {filterItems(items).map((item) => {
        const key = `seo_${keyPrefix}_${item.slug}`;
        const has = !!seoConfigs[key];
        return (
          <button
            key={item.slug}
            onClick={() => openEdit(key, (item.name || item.title)!)}
            className="w-full text-left flex items-center justify-between px-4 py-3 border border-border hover:bg-secondary/50 transition-colors"
          >
            <span className="text-sm">{item.name || item.title}</span>
            <span className={`text-[10px] uppercase tracking-wider ${has ? "text-green-600" : "text-muted-foreground"}`}>
              {has ? "Configured" : "Not set"}
            </span>
          </button>
        );
      })}
      {filterItems(items).length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">No items match your search.</p>
      )}
    </div>
  );

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">SEO Manager</h1>
          <p className="text-sm text-muted-foreground">Manage meta titles, descriptions, keywords & Open Graph images</p>
        </div>
        {!editing && (
          <Button
            variant="outline"
            onClick={regenerateSitemaps}
            disabled={regenerating}
            className="gap-2"
          >
            {regenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {regenerating ? "Generating..." : "Regenerate Sitemaps"}
          </Button>
        )}
      </div>

      {editing ? (
        <div className="max-w-2xl space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium">Editing: {editing.label}</h2>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>← Back</Button>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Meta Title <span className="text-muted-foreground text-xs">(max 60 chars)</span></Label>
              <Input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                maxLength={60}
                placeholder="Page title for search engines"
              />
              <p className="text-xs text-muted-foreground">{editing.title.length}/60</p>
            </div>
            <div className="space-y-2">
              <Label>Meta Description <span className="text-muted-foreground text-xs">(max 160 chars)</span></Label>
              <Textarea
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                maxLength={160}
                rows={3}
                placeholder="Brief page description for search results"
              />
              <p className="text-xs text-muted-foreground">{editing.description.length}/160</p>
            </div>
            <div className="space-y-2">
              <Label>Keywords <span className="text-muted-foreground text-xs">(comma-separated)</span></Label>
              <Input
                value={editing.keywords}
                onChange={(e) => setEditing({ ...editing, keywords: e.target.value })}
                placeholder="jersey, football, sports, premium"
              />
            </div>
            <div className="space-y-2">
              <Label>OG Image URL</Label>
              <p className="text-xs text-muted-foreground">Recommended 1200×630px. Used for social sharing previews (Facebook, Twitter, WhatsApp).</p>
              <ImageUpload
                value={editing.ogImage}
                onChange={(url) => setEditing({ ...editing, ogImage: url })}
                bucket="media"
                folder="seo-og"
              />
              <Input
                value={editing.ogImage}
                onChange={(e) => setEditing({ ...editing, ogImage: e.target.value })}
                placeholder="Or paste image URL https://..."
              />
            </div>
            <div className="space-y-2">
              <Label>Canonical URL <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <p className="text-xs text-muted-foreground">
                Auto-filled from this entry's route. Edit only if you renamed a slug or want to point search engines to a different URL.
              </p>
              <div className="flex gap-2">
                <Input
                  value={editing.canonicalUrl}
                  onChange={(e) => setEditing({ ...editing, canonicalUrl: e.target.value })}
                  placeholder="https://www.rollthejersey.com/product/your-slug"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing({ ...editing, canonicalUrl: deriveCanonical(editing.key) })}
                  title="Reset to auto-generated URL"
                >
                  Auto
                </Button>
              </div>
            </div>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save SEO Settings"}
            </Button>
          </div>

          {/* Preview */}
          <div className="border border-border p-4 space-y-1 mt-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Google Search Preview</p>
            <p className="text-blue-600 text-lg leading-tight truncate">
              {editing.title || "Page Title — Roll The Jersey"}
            </p>
            <p className="text-green-700 text-sm">www.rollthejersey.com</p>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {editing.description || "No description set."}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pages..."
                className="pl-9"
              />
            </div>
          </div>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="pages">Pages</TabsTrigger>
              <TabsTrigger value="products">Products</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="leagues">Leagues</TabsTrigger>
              <TabsTrigger value="static">Static Pages</TabsTrigger>
              <TabsTrigger value="blog">Blog Posts</TabsTrigger>
              <TabsTrigger value="diagnostics" className="gap-1.5">
                <Activity className="h-3.5 w-3.5" /> Diagnostics
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pages" className="mt-4">
              <div className="space-y-1">
                {defaultPages
                  .filter((p) => p.label.toLowerCase().includes(search.toLowerCase()))
                  .map((p) => (
                    <button
                      key={p.key}
                      onClick={() => openEdit(p.key, p.label)}
                      className="w-full text-left flex items-center justify-between px-4 py-3 border border-border hover:bg-secondary/50 transition-colors"
                    >
                      <span className="text-sm flex items-center gap-2">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                        {p.label}
                      </span>
                      <span className={`text-[10px] uppercase tracking-wider ${seoConfigs[p.key] ? "text-green-600" : "text-muted-foreground"}`}>
                        {seoConfigs[p.key] ? "Configured" : "Not set"}
                      </span>
                    </button>
                  ))}
              </div>
            </TabsContent>

            <TabsContent value="products" className="mt-4">
              <SEOList items={products} keyPrefix="product" />
            </TabsContent>

            <TabsContent value="categories" className="mt-4">
              <SEOList items={categories} keyPrefix="category" />
            </TabsContent>

            <TabsContent value="leagues" className="mt-4">
              <SEOList items={leagues} keyPrefix="league" />
            </TabsContent>

            <TabsContent value="static" className="mt-4">
              <SEOList items={staticPages.map((p) => ({ name: p.title, slug: p.slug }))} keyPrefix="page" />
            </TabsContent>

            <TabsContent value="blog" className="mt-4">
              <SEOList items={blogPosts.map((p: any) => ({ name: p.title, slug: p.slug }))} keyPrefix="blog" />
            </TabsContent>

            <TabsContent value="diagnostics" className="mt-4">
              <SEODiagnostics
                seoConfigs={seoConfigs}
                products={products}
                categories={categories}
                leagues={leagues}
                staticPages={staticPages}
                blogPosts={blogPosts}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </AdminLayout>
  );
};

export default SEOAdmin;
