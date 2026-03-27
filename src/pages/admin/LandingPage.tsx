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
import { Save, Plus, Trash2, GripVertical } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import ProductPicker from "@/components/admin/ProductPicker";

const AdminLandingPage = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  // ── State ──
  const [logoUrl, setLogoUrl] = useState("");
  const [hero, setHero] = useState({ title: "", subtitle: "", image_url: "", button_text: "", button_link: "" });
  const [split, setSplit] = useState({ title: "", description: "", image_url: "", button_text: "", button_link: "" });
  const [cta, setCta] = useState({ title: "", description: "", button_text: "", button_link: "" });

  // Toggles
  const [offersEnabled, setOffersEnabled] = useState(true);
  const [bestSellerEnabled, setBestSellerEnabled] = useState(true);
  const [exclusivesEnabled, setExclusivesEnabled] = useState(true);
  const [featuredEnabled, setFeaturedEnabled] = useState(true);
  const [leaguesEnabled, setLeaguesEnabled] = useState(true);
  const [retroEnabled, setRetroEnabled] = useState(true);

  // Product picks
  const [offerProducts, setOfferProducts] = useState<string[]>([]);
  const [bestSellerProducts, setBestSellerProducts] = useState<string[]>([]);
  const [exclusiveProducts, setExclusiveProducts] = useState<string[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<string[]>([]);
  const [retroProducts, setRetroProducts] = useState<string[]>([]);

  // Leagues
  const [leagues, setLeagues] = useState<{ name: string; slug: string; logo: string }[]>([]);

  // Promo banners
  const [promos, setPromos] = useState<{ title: string; subtitle: string; image: string; link: string; buttonText: string }[]>([]);

  // Brand logos
  const [brandLogos, setBrandLogos] = useState<string[]>([]);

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
    if (configs.hero) setHero(configs.hero);
    if (configs.split_section) setSplit(configs.split_section);
    if (configs.cta_section) setCta(configs.cta_section);
    if (configs.logo) setLogoUrl(configs.logo?.url ?? "");

    const t = configs.landing_toggles;
    if (t) {
      setOffersEnabled(t.offers ?? true);
      setBestSellerEnabled(t.bestSeller ?? true);
      setExclusivesEnabled(t.exclusives ?? true);
      setFeaturedEnabled(t.featured ?? true);
      setLeaguesEnabled(t.leagues ?? true);
      setRetroEnabled(t.retro ?? true);
    }

    if (configs.landing_products) {
      const lp = configs.landing_products;
      setOfferProducts(lp.offers ?? []);
      setBestSellerProducts(lp.bestSeller ?? []);
      setExclusiveProducts(lp.exclusives ?? []);
      setFeaturedProducts(lp.featured ?? []);
      setRetroProducts(lp.retro ?? []);
    }

    if (configs.landing_leagues) setLeagues(configs.landing_leagues);
    if (configs.landing_promos) setPromos(configs.landing_promos);
    if (configs.brand_logos) setBrandLogos(configs.brand_logos);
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

  const saveToggles = () => save("landing_toggles", {
    offers: offersEnabled,
    bestSeller: bestSellerEnabled,
    exclusives: exclusivesEnabled,
    featured: featuredEnabled,
    leagues: leaguesEnabled,
    retro: retroEnabled,
  });

  const saveProducts = () => save("landing_products", {
    offers: offerProducts,
    bestSeller: bestSellerProducts,
    exclusives: exclusiveProducts,
    featured: featuredProducts,
    retro: retroProducts,
  });

  // ── League helpers ──
  const addLeague = () => setLeagues([...leagues, { name: "", slug: "", logo: "" }]);
  const updateLeague = (i: number, field: string, val: string) => {
    const n = [...leagues];
    (n[i] as any)[field] = val;
    setLeagues(n);
  };
  const removeLeague = (i: number) => setLeagues(leagues.filter((_, idx) => idx !== i));

  // ── Promo helpers ──
  const addPromo = () => setPromos([...promos, { title: "", subtitle: "", image: "", link: "", buttonText: "" }]);
  const updatePromo = (i: number, field: string, val: string) => {
    const n = [...promos];
    (n[i] as any)[field] = val;
    setPromos(n);
  };
  const removePromo = (i: number) => setPromos(promos.filter((_, idx) => idx !== i));

  // ── Brand logo helpers ──
  const addBrandLogo = () => setBrandLogos([...brandLogos, ""]);
  const updateBrandLogo = (i: number, val: string) => {
    const n = [...brandLogos];
    n[i] = val;
    setBrandLogos(n);
  };
  const removeBrandLogo = (i: number) => setBrandLogos(brandLogos.filter((_, idx) => idx !== i));

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Landing Page</h1>
      <p className="text-sm text-muted-foreground mb-8 font-normal">Customize your storefront landing page sections</p>

      <div className="space-y-8 max-w-4xl">
        {/* ── Logo ── */}
        <Section title="Website Logo" desc="Upload your store logo for the navbar.">
          <ImageUpload label="Logo" value={logoUrl} onChange={setLogoUrl} />
          <Button onClick={() => save("logo", { url: logoUrl })}><Save className="h-4 w-4 mr-2" />Save Logo</Button>
        </Section>

        {/* ── Global Toggles ── */}
        <Section title="Section Visibility" desc="Toggle landing page sections on or off.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ToggleRow label="League Categories" checked={leaguesEnabled} onChange={setLeaguesEnabled} />
            <ToggleRow label="Offers Corner" checked={offersEnabled} onChange={setOffersEnabled} />
            <ToggleRow label="Best Seller" checked={bestSellerEnabled} onChange={setBestSellerEnabled} />
            <ToggleRow label="Exclusives Carousel" checked={exclusivesEnabled} onChange={setExclusivesEnabled} />
            <ToggleRow label="Featured Collection" checked={featuredEnabled} onChange={setFeaturedEnabled} />
            <ToggleRow label="Retro Classic" checked={retroEnabled} onChange={setRetroEnabled} />
          </div>
          <Button onClick={saveToggles}><Save className="h-4 w-4 mr-2" />Save Toggles</Button>
        </Section>

        {/* ── Hero ── */}
        <Section title="Hero Banner" desc="Main banner with CTA.">
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Title</Label><Input value={hero.title} onChange={(e) => setHero({ ...hero, title: e.target.value })} /></div>
            <div><Label>Subtitle</Label><Input value={hero.subtitle} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} /></div>
          </div>
          <ImageUpload label="Hero Image" value={hero.image_url} onChange={(url) => setHero({ ...hero, image_url: url })} />
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Button Text</Label><Input value={hero.button_text} onChange={(e) => setHero({ ...hero, button_text: e.target.value })} /></div>
            <div><Label>Button Link</Label><Input value={hero.button_link} onChange={(e) => setHero({ ...hero, button_link: e.target.value })} placeholder="/category/football" /></div>
          </div>
          <Button onClick={() => save("hero", hero)}><Save className="h-4 w-4 mr-2" />Save Hero</Button>
        </Section>

        {/* ── Brand Marquee Logos ── */}
        <Section title="Brand Marquee" desc="Upload brand logos for the scrolling marquee.">
          {brandLogos.map((logo, i) => (
            <div key={i} className="flex items-end gap-3">
              <div className="flex-1">
                <ImageUpload label={`Logo ${i + 1}`} value={logo} onChange={(url) => updateBrandLogo(i, url)} />
              </div>
              <Button variant="ghost" size="sm" onClick={() => removeBrandLogo(i)} className="mb-1">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={addBrandLogo}><Plus className="h-3 w-3 mr-1" />Add Logo</Button>
            <Button onClick={() => save("brand_logos", brandLogos)}><Save className="h-4 w-4 mr-2" />Save Logos</Button>
          </div>
        </Section>

        {/* ── League Categories ── */}
        <Section title="League Categories" desc="Manage league items shown on the landing page.">
          {leagues.map((league, i) => (
            <div key={i} className="border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">League {i + 1}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => removeLeague(i)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Name</Label><Input value={league.name} onChange={(e) => updateLeague(i, "name", e.target.value)} /></div>
                <div><Label>Link Slug</Label><Input value={league.slug} onChange={(e) => updateLeague(i, "slug", e.target.value)} placeholder="premier-league" /></div>
              </div>
              <ImageUpload label="League Logo" value={league.logo} onChange={(url) => updateLeague(i, "logo", url)} />
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={addLeague}><Plus className="h-3 w-3 mr-1" />Add League</Button>
            <Button onClick={() => save("landing_leagues", leagues)}><Save className="h-4 w-4 mr-2" />Save Leagues</Button>
          </div>
        </Section>

        {/* ── Product Sections ── */}
        <Section title="Product Sections" desc="Choose which products appear in each landing section.">
          <ProductPicker label="Offers Corner Products" selectedIds={offerProducts} onChange={setOfferProducts} />
          <ProductPicker label="Best Seller Products" selectedIds={bestSellerProducts} onChange={setBestSellerProducts} />
          <ProductPicker label="Exclusives Products" selectedIds={exclusiveProducts} onChange={setExclusiveProducts} />
          <ProductPicker label="Featured Collection Products" selectedIds={featuredProducts} onChange={setFeaturedProducts} />
          <ProductPicker label="Retro Classic Products" selectedIds={retroProducts} onChange={setRetroProducts} />
          <Button onClick={saveProducts}><Save className="h-4 w-4 mr-2" />Save Product Selections</Button>
        </Section>

        {/* ── Promo Banners ── */}
        <Section title="Promo Banners" desc="Editable promotional blocks.">
          {promos.map((promo, i) => (
            <div key={i} className="border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Banner {i + 1}</span>
                <Button variant="ghost" size="sm" onClick={() => removePromo(i)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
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
        </Section>

        {/* ── Split Section ── */}
        <Section title="Split Section (50/50)" desc="Featured promo with image + text.">
          <div><Label>Title</Label><Input value={split.title} onChange={(e) => setSplit({ ...split, title: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea value={split.description} onChange={(e) => setSplit({ ...split, description: e.target.value })} rows={3} /></div>
          <ImageUpload label="Split Image" value={split.image_url} onChange={(url) => setSplit({ ...split, image_url: url })} />
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Button Text</Label><Input value={split.button_text} onChange={(e) => setSplit({ ...split, button_text: e.target.value })} /></div>
            <div><Label>Button Link</Label><Input value={split.button_link} onChange={(e) => setSplit({ ...split, button_link: e.target.value })} /></div>
          </div>
          <Button onClick={() => save("split_section", split)}><Save className="h-4 w-4 mr-2" />Save Split</Button>
        </Section>

        {/* ── CTA ── */}
        <Section title="CTA Section" desc="Bottom call-to-action banner.">
          <div><Label>Title</Label><Input value={cta.title} onChange={(e) => setCta({ ...cta, title: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea value={cta.description} onChange={(e) => setCta({ ...cta, description: e.target.value })} rows={3} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Button Text</Label><Input value={cta.button_text} onChange={(e) => setCta({ ...cta, button_text: e.target.value })} /></div>
            <div><Label>Button Link</Label><Input value={cta.button_link} onChange={(e) => setCta({ ...cta, button_link: e.target.value })} /></div>
          </div>
          <Button onClick={() => save("cta_section", cta)}><Save className="h-4 w-4 mr-2" />Save CTA</Button>
        </Section>
      </div>
    </AdminLayout>
  );
};

// ── Helper Components ──
const Section = ({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) => (
  <div className="border border-border p-6 space-y-4">
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground font-normal">{desc}</p>
    </div>
    {children}
  </div>
);

const ToggleRow = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-center justify-between p-3 border border-border">
    <span className="text-sm font-normal">{label}</span>
    <Switch checked={checked} onCheckedChange={onChange} aria-label={`Toggle ${label}`} />
  </div>
);

export default AdminLandingPage;
