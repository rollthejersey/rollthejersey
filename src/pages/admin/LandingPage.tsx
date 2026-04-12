import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Save, Plus, Trash2, GripVertical, ArrowUp, ArrowDown } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import MultiImageUpload from "@/components/admin/MultiImageUpload";
import ProductPicker from "@/components/admin/ProductPicker";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface CustomProductSection {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  label: string;
  columns: 2 | 3 | 4;
  viewAllLink: string;
  productIds: string[];
  enabled: boolean;
}

interface CustomSection {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  image: string;
  ctaText: string;
  ctaLink: string;
  enabled: boolean;
}

const AdminLandingPage = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const [deleteTarget, setDeleteTarget] = useState<{ key: string; label: string } | null>(null);

  // ── State ──
  const [logoUrl, setLogoUrl] = useState("");
  const [hero, setHero] = useState({ title: "", subtitle: "", images: [] as string[], button_text: "", button_link: "" });
  const [split, setSplit] = useState({ title: "", description: "", image_url: "", button_text: "", button_link: "" });
  const [cta, setCta] = useState({ title: "", description: "", button_text: "", button_link: "" });

  const [toggles, setToggles] = useState<Record<string, boolean>>({
    offers: true, bestSeller: true, exclusives: true, featured: true, leagues: true, retro: true,
    hero: true, marquee: true, promos: true, split: true, newsletter: true, cta: true, features: true, newArrivals: true,
  });

  const [deleted, setDeleted] = useState<string[]>([]);

  // Built-in product picks
  const [offerProducts, setOfferProducts] = useState<string[]>([]);
  const [bestSellerProducts, setBestSellerProducts] = useState<string[]>([]);
  const [exclusiveProducts, setExclusiveProducts] = useState<string[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<string[]>([]);
  const [retroProducts, setRetroProducts] = useState<string[]>([]);
  const [newArrivalProducts, setNewArrivalProducts] = useState<string[]>([]);

  const [leagues, setLeagues] = useState<{ name: string; subtitle: string; slug: string; logo: string }[]>([]);
  const [promos, setPromos] = useState<{ title: string; subtitle: string; image: string; link: string; buttonText: string }[]>([]);
  const [brandLogos, setBrandLogos] = useState<string[]>([]);
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);
  const [customProductSections, setCustomProductSections] = useState<CustomProductSection[]>([]);

  // Section ordering
  const [sectionOrder, setSectionOrder] = useState<string[]>([
    "hero", "marquee", "leagues", "offers", "promos", "newArrivals",
    "bestSeller", "exclusives", "split", "featured", "retro",
    "customProductSections", "customSections", "features", "newsletter", "cta",
  ]);

  // ── Load ──
  const { data: configs } = useQuery({
    queryKey: ["admin-site-config"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("*");
      const map: Record<string, any> = {};
      (data ?? []).forEach((r: any) => { map[r.key] = r.value; });
      return map;
    },
  });

  useEffect(() => {
    if (!configs) return;
    if (configs.hero) {
      const h = configs.hero;
      setHero({
        title: h.title ?? "",
        subtitle: h.subtitle ?? "",
        images: h.images ?? (h.image_url ? [h.image_url] : []),
        button_text: h.button_text ?? "",
        button_link: h.button_link ?? "",
      });
    }
    if (configs.split_section) setSplit(configs.split_section);
    if (configs.cta_section) setCta(configs.cta_section);
    if (configs.logo) setLogoUrl(configs.logo?.url ?? "");
    if (configs.landing_toggles) setToggles((prev) => ({ ...prev, ...configs.landing_toggles }));
    if (configs.landing_deleted) setDeleted(configs.landing_deleted);
    if (configs.landing_products) {
      const lp = configs.landing_products;
      setOfferProducts(lp.offers ?? []);
      setBestSellerProducts(lp.bestSeller ?? []);
      setExclusiveProducts(lp.exclusives ?? []);
      setFeaturedProducts(lp.featured ?? []);
      setRetroProducts(lp.retro ?? []);
      setNewArrivalProducts(lp.newArrivals ?? []);
    }
    if (configs.landing_leagues) setLeagues(configs.landing_leagues);
    if (configs.landing_promos) setPromos(configs.landing_promos);
    if (configs.brand_logos) setBrandLogos(configs.brand_logos);
    if (configs.landing_custom_sections) setCustomSections(configs.landing_custom_sections);
    if (configs.landing_custom_product_sections) setCustomProductSections(configs.landing_custom_product_sections);
    if (configs.landing_section_order) setSectionOrder(configs.landing_section_order);
  }, [configs]);

  const save = async (key: string, value: any) => {
    const { error } = await (supabase as any)
      .from("site_config")
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Saved!" });
    qc.invalidateQueries({ queryKey: ["admin-site-config"] });
    qc.invalidateQueries({ queryKey: ["site-config"] });
  };

  const saveToggles = (t: Record<string, boolean>) => { setToggles(t); save("landing_toggles", t); };
  const toggle = (key: string) => saveToggles({ ...toggles, [key]: !toggles[key] });

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const newDeleted = [...deleted, deleteTarget.key];
    setDeleted(newDeleted);
    save("landing_deleted", newDeleted);
    toast({ title: "Block deleted" });
    setDeleteTarget(null);
  };

  const saveProducts = () => save("landing_products", {
    offers: offerProducts, bestSeller: bestSellerProducts,
    exclusives: exclusiveProducts, featured: featuredProducts,
    retro: retroProducts, newArrivals: newArrivalProducts,
  });

  // League helpers
  const addLeague = () => setLeagues([...leagues, { name: "", subtitle: "", slug: "", logo: "" }]);
  const updateLeague = (i: number, field: string, val: string) => { const n = [...leagues]; (n[i] as any)[field] = val; setLeagues(n); };
  const removeLeague = (i: number) => setLeagues(leagues.filter((_, idx) => idx !== i));

  // Promo helpers
  const addPromo = () => setPromos([...promos, { title: "", subtitle: "", image: "", link: "", buttonText: "" }]);
  const updatePromo = (i: number, field: string, val: string) => { const n = [...promos]; (n[i] as any)[field] = val; setPromos(n); };
  const removePromo = (i: number) => setPromos(promos.filter((_, idx) => idx !== i));

  // Brand logo helpers
  const addBrandLogo = () => setBrandLogos([...brandLogos, ""]);
  const updateBrandLogo = (i: number, val: string) => { const n = [...brandLogos]; n[i] = val; setBrandLogos(n); };
  const removeBrandLogo = (i: number) => setBrandLogos(brandLogos.filter((_, idx) => idx !== i));

  // Custom section helpers
  const addCustomSection = () => {
    setCustomSections([...customSections, { id: crypto.randomUUID(), name: "", title: "", subtitle: "", image: "", ctaText: "", ctaLink: "", enabled: true }]);
  };
  const updateCustomSection = (i: number, field: string, val: any) => { const n = [...customSections]; (n[i] as any)[field] = val; setCustomSections(n); };
  const removeCustomSection = (i: number) => setCustomSections(customSections.filter((_, idx) => idx !== i));

  // Custom product section helpers
  const addCustomProductSection = () => {
    setCustomProductSections([...customProductSections, {
      id: crypto.randomUUID(), name: "", title: "", subtitle: "", label: "",
      columns: 4, viewAllLink: "", productIds: [], enabled: true,
    }]);
  };
  const updateCPS = (i: number, field: string, val: any) => { const n = [...customProductSections]; (n[i] as any)[field] = val; setCustomProductSections(n); };
  const removeCPS = (i: number) => setCustomProductSections(customProductSections.filter((_, idx) => idx !== i));

  // Reorder
  const moveSection = (key: string, dir: "up" | "down") => {
    const arr = [...sectionOrder];
    const idx = arr.indexOf(key);
    if (idx < 0) return;
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setSectionOrder(arr);
    save("landing_section_order", arr);
  };

  const isDeleted = (key: string) => deleted.includes(key);

  const blocks = [
    { key: "hero", label: "Hero Banner" },
    { key: "marquee", label: "Brand Marquee" },
    { key: "leagues", label: "League Categories" },
    { key: "offers", label: "Offers Corner" },
    { key: "promos", label: "Promo Banners" },
    { key: "newArrivals", label: "New Arrivals" },
    { key: "bestSeller", label: "Best Seller" },
    { key: "exclusives", label: "Exclusives" },
    { key: "split", label: "Split Promo" },
    { key: "featured", label: "Featured Collection" },
    { key: "retro", label: "Retro Classic" },
    { key: "features", label: "Feature Strip" },
    { key: "newsletter", label: "Newsletter" },
    { key: "cta", label: "CTA Banner" },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Landing Page</h1>
      <p className="text-sm text-muted-foreground mb-8 font-normal">Customize your storefront landing page sections</p>

      <div className="space-y-6 max-w-4xl">

        {/* ── Global Toggles ── */}
        <Section title="Section Visibility" desc="Toggle and delete landing page blocks.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {blocks.filter(b => !isDeleted(b.key)).map((b) => (
              <div key={b.key} className="flex items-center justify-between p-3 border border-border transition-all duration-200 hover:bg-secondary/30">
                <span className="text-sm font-normal">{b.label}</span>
                <div className="flex items-center gap-2">
                  <Switch checked={toggles[b.key] !== false} onCheckedChange={() => toggle(b.key)} aria-label={`Toggle ${b.label}`} />
                  <button onClick={() => setDeleteTarget({ key: b.key, label: b.label })} className="text-destructive hover:text-destructive/80 transition-colors" aria-label={`Delete ${b.label}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* ── Section Ordering ── */}
        <Section title="Section Order" desc="Drag sections up/down to reorder the landing page layout.">
          <div className="space-y-1">
            {sectionOrder.filter(k => !isDeleted(k)).map((key, idx) => {
              const b = blocks.find(b => b.key === key);
              const label = b?.label ?? (key === "customProductSections" ? "Custom Product Sections" : key === "customSections" ? "Custom Sections" : key);
              return (
                <div key={key} className="flex items-center justify-between p-2 border border-border text-sm">
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <span>{label}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => moveSection(key, "up")} disabled={idx === 0} className="p-1 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label={`Move ${label} up`}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => moveSection(key, "down")} disabled={idx === sectionOrder.filter(k => !isDeleted(k)).length - 1} className="p-1 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label={`Move ${label} down`}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {/* ── Logo ── */}
        <Section title="Website Logo" desc="Upload your store logo.">
          <ImageUpload label="Logo" value={logoUrl} onChange={setLogoUrl} />
          <Button onClick={() => save("logo", { url: logoUrl })}><Save className="h-4 w-4 mr-2" />Save Logo</Button>
        </Section>

        <Accordion type="multiple" className="space-y-2">

          {/* ── Hero ── */}
          {!isDeleted("hero") && (
            <AccordionItem value="hero" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">Hero Banner (Carousel)</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Title</Label><Input value={hero.title} onChange={(e) => setHero({ ...hero, title: e.target.value })} /></div>
                  <div><Label>Subtitle</Label><Input value={hero.subtitle} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} /></div>
                </div>
                <div>
                  <Label className="mb-2 block">Hero Images (carousel if multiple)</Label>
                  <MultiImageUpload value={hero.images} onChange={(imgs) => setHero({ ...hero, images: imgs })} folder="hero" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Button Text</Label><Input value={hero.button_text} onChange={(e) => setHero({ ...hero, button_text: e.target.value })} /></div>
                  <div><Label>Button Link</Label><Input value={hero.button_link} onChange={(e) => setHero({ ...hero, button_link: e.target.value })} placeholder="/category/football" /></div>
                </div>
                <Button onClick={() => save("hero", hero)}><Save className="h-4 w-4 mr-2" />Save Hero</Button>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── Brand Marquee ── */}
          {!isDeleted("marquee") && (
            <AccordionItem value="marquee" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">Brand Marquee</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                {brandLogos.map((logo, i) => (
                  <div key={i} className="flex items-end gap-3">
                    <div className="flex-1"><ImageUpload label={`Logo ${i + 1}`} value={logo} onChange={(url) => updateBrandLogo(i, url)} /></div>
                    <Button variant="ghost" size="sm" onClick={() => removeBrandLogo(i)} className="mb-1"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={addBrandLogo}><Plus className="h-3 w-3 mr-1" />Add Logo</Button>
                  <Button onClick={() => save("brand_logos", brandLogos)}><Save className="h-4 w-4 mr-2" />Save Logos</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── League Categories ── */}
          {!isDeleted("leagues") && (
            <AccordionItem value="leagues" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">League Categories</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                {leagues.map((league, i) => (
                  <div key={i} className="border border-border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><GripVertical className="h-4 w-4 text-muted-foreground" /><span className="text-sm font-medium">League {i + 1}</span></div>
                      <Button variant="ghost" size="sm" onClick={() => removeLeague(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>Name</Label><Input value={league.name} onChange={(e) => updateLeague(i, "name", e.target.value)} /></div>
                      <div><Label>Subtitle</Label><Input value={league.subtitle ?? ""} onChange={(e) => updateLeague(i, "subtitle", e.target.value)} /></div>
                    </div>
                    <div><Label>Link Slug</Label><Input value={league.slug} onChange={(e) => updateLeague(i, "slug", e.target.value)} placeholder="premier-league" /></div>
                    <ImageUpload label="League Logo" value={league.logo} onChange={(url) => updateLeague(i, "logo", url)} />
                  </div>
                ))}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={addLeague}><Plus className="h-3 w-3 mr-1" />Add League</Button>
                  <Button onClick={() => save("landing_leagues", leagues)}><Save className="h-4 w-4 mr-2" />Save Leagues</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── Built-in Product Sections ── */}
          <AccordionItem value="products" className="border border-border px-4">
            <AccordionTrigger className="text-sm font-medium">Product Sections</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              {!isDeleted("newArrivals") && <ProductPicker label="New Arrivals Products" selectedIds={newArrivalProducts} onChange={setNewArrivalProducts} />}
              {!isDeleted("offers") && <ProductPicker label="Offers Corner Products" selectedIds={offerProducts} onChange={setOfferProducts} />}
              {!isDeleted("bestSeller") && <ProductPicker label="Best Seller Products" selectedIds={bestSellerProducts} onChange={setBestSellerProducts} />}
              {!isDeleted("exclusives") && <ProductPicker label="Exclusives Products" selectedIds={exclusiveProducts} onChange={setExclusiveProducts} />}
              {!isDeleted("featured") && <ProductPicker label="Featured Collection Products" selectedIds={featuredProducts} onChange={setFeaturedProducts} />}
              {!isDeleted("retro") && <ProductPicker label="Retro Classic Products" selectedIds={retroProducts} onChange={setRetroProducts} />}
              <Button onClick={saveProducts}><Save className="h-4 w-4 mr-2" />Save Product Selections</Button>
            </AccordionContent>
          </AccordionItem>

          {/* ── Custom Product Sections ── */}
          <AccordionItem value="custom-product-sections" className="border border-border px-4">
            <AccordionTrigger className="text-sm font-medium">Custom Product Sections</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              {customProductSections.map((sec, i) => (
                <div key={sec.id} className="border border-border p-4 space-y-3 transition-all duration-200 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{sec.name || `Section ${i + 1}`}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={sec.enabled} onCheckedChange={(v) => updateCPS(i, "enabled", v)} aria-label={`Toggle ${sec.name}`} />
                      <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ key: `cps-${i}`, label: sec.name || `Custom Section ${i + 1}` })}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Section Name</Label><Input value={sec.name} onChange={(e) => updateCPS(i, "name", e.target.value)} placeholder="e.g. Football Jerseys" /></div>
                    <div><Label>Title</Label><Input value={sec.title} onChange={(e) => updateCPS(i, "title", e.target.value)} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label>Label (emoji prefix)</Label><Input value={sec.label} onChange={(e) => updateCPS(i, "label", e.target.value)} placeholder="⚽ Football" /></div>
                    <div>
                      <Label>Columns</Label>
                      <select className="w-full h-10 border border-input bg-background px-3 text-sm" value={sec.columns} onChange={(e) => updateCPS(i, "columns", Number(e.target.value))} aria-label="Column count">
                        <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
                      </select>
                    </div>
                    <div><Label>View All Link</Label><Input value={sec.viewAllLink} onChange={(e) => updateCPS(i, "viewAllLink", e.target.value)} placeholder="/category/football" /></div>
                  </div>
                  <ProductPicker label="Products" selectedIds={sec.productIds} onChange={(ids) => updateCPS(i, "productIds", ids)} />
                </div>
              ))}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={addCustomProductSection}><Plus className="h-3 w-3 mr-1" />Add Product Section</Button>
                <Button onClick={() => save("landing_custom_product_sections", customProductSections)}><Save className="h-4 w-4 mr-2" />Save Custom Product Sections</Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ── Promo Banners ── */}
          {!isDeleted("promos") && (
            <AccordionItem value="promos" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">Promo Banners</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                {promos.map((promo, i) => (
                  <div key={i} className="border border-border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Banner {i + 1}</span>
                      <Button variant="ghost" size="sm" onClick={() => removePromo(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>Title</Label><Input value={promo.title} onChange={(e) => updatePromo(i, "title", e.target.value)} /></div>
                      <div><Label>Subtitle</Label><Input value={promo.subtitle} onChange={(e) => updatePromo(i, "subtitle", e.target.value)} /></div>
                    </div>
                    <ImageUpload label="Banner Image" value={promo.image} onChange={(url) => updatePromo(i, "image", url)} />
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>CTA Text</Label><Input value={promo.buttonText} onChange={(e) => updatePromo(i, "buttonText", e.target.value)} /></div>
                      <div><Label>CTA Link</Label><Input value={promo.link} onChange={(e) => updatePromo(i, "link", e.target.value)} placeholder="/category/football" /></div>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={addPromo}><Plus className="h-3 w-3 mr-1" />Add Banner</Button>
                  <Button onClick={() => save("landing_promos", promos)}><Save className="h-4 w-4 mr-2" />Save Promos</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── Split Section ── */}
          {!isDeleted("split") && (
            <AccordionItem value="split" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">Split Promo Section</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                <div><Label>Title</Label><Input value={split.title} onChange={(e) => setSplit({ ...split, title: e.target.value })} /></div>
                <div><Label>Description</Label><Textarea value={split.description} onChange={(e) => setSplit({ ...split, description: e.target.value })} rows={3} /></div>
                <ImageUpload label="Split Image" value={split.image_url} onChange={(url) => setSplit({ ...split, image_url: url })} />
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Button Text</Label><Input value={split.button_text} onChange={(e) => setSplit({ ...split, button_text: e.target.value })} /></div>
                  <div><Label>Button Link</Label><Input value={split.button_link} onChange={(e) => setSplit({ ...split, button_link: e.target.value })} /></div>
                </div>
                <Button onClick={() => save("split_section", split)}><Save className="h-4 w-4 mr-2" />Save Split</Button>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── CTA ── */}
          {!isDeleted("cta") && (
            <AccordionItem value="cta" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">CTA Section</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                <div><Label>Title</Label><Input value={cta.title} onChange={(e) => setCta({ ...cta, title: e.target.value })} /></div>
                <div><Label>Description</Label><Textarea value={cta.description} onChange={(e) => setCta({ ...cta, description: e.target.value })} rows={3} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Button Text</Label><Input value={cta.button_text} onChange={(e) => setCta({ ...cta, button_text: e.target.value })} /></div>
                  <div><Label>Button Link</Label><Input value={cta.button_link} onChange={(e) => setCta({ ...cta, button_link: e.target.value })} /></div>
                </div>
                <Button onClick={() => save("cta_section", cta)}><Save className="h-4 w-4 mr-2" />Save CTA</Button>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── Custom Sections ── */}
          <AccordionItem value="custom" className="border border-border px-4">
            <AccordionTrigger className="text-sm font-medium">Custom Sections</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              {customSections.map((sec, i) => (
                <div key={sec.id} className="border border-border p-4 space-y-3 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{sec.name || `Section ${i + 1}`}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={sec.enabled} onCheckedChange={(v) => updateCustomSection(i, "enabled", v)} aria-label={`Toggle ${sec.name}`} />
                      <Button variant="ghost" size="sm" onClick={() => removeCustomSection(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Section Name</Label><Input value={sec.name} onChange={(e) => updateCustomSection(i, "name", e.target.value)} placeholder="e.g. Summer Sale" /></div>
                    <div><Label>Title</Label><Input value={sec.title} onChange={(e) => updateCustomSection(i, "title", e.target.value)} /></div>
                  </div>
                  <div><Label>Subtitle</Label><Input value={sec.subtitle} onChange={(e) => updateCustomSection(i, "subtitle", e.target.value)} /></div>
                  <ImageUpload label="Section Image" value={sec.image} onChange={(url) => updateCustomSection(i, "image", url)} />
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>CTA Text</Label><Input value={sec.ctaText} onChange={(e) => updateCustomSection(i, "ctaText", e.target.value)} /></div>
                    <div><Label>CTA Link</Label><Input value={sec.ctaLink} onChange={(e) => updateCustomSection(i, "ctaLink", e.target.value)} placeholder="/category/sale" /></div>
                  </div>
                </div>
              ))}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={addCustomSection}><Plus className="h-3 w-3 mr-1" />Add Custom Section</Button>
                <Button onClick={() => save("landing_custom_sections", customSections)}><Save className="h-4 w-4 mr-2" />Save Custom Sections</Button>
              </div>
            </AccordionContent>
          </AccordionItem>

        </Accordion>
      </div>

      {/* ── Delete Confirmation Dialog ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this section?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the <strong>{deleteTarget?.label}</strong> block from your landing page. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTarget?.key.startsWith("cps-")) {
                  const idx = parseInt(deleteTarget.key.replace("cps-", ""));
                  removeCPS(idx);
                  save("landing_custom_product_sections", customProductSections.filter((_, i) => i !== idx));
                  setDeleteTarget(null);
                } else {
                  confirmDelete();
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

const Section = ({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) => (
  <div className="border border-border p-6 space-y-4">
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground font-normal">{desc}</p>
    </div>
    {children}
  </div>
);

export default AdminLandingPage;
