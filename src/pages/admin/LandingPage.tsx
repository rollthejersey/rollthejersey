import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Save, Plus, Trash2, GripVertical, ArrowUp, ArrowDown } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import HeroMediaUpload from "@/components/admin/HeroMediaUpload";
import ProductPicker from "@/components/admin/ProductPicker";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import AnimatedText, { LabelAnimationKind } from "@/components/landing/AnimatedText";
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
  headerAnimation?: "none" | "glitch" | "typewriter" | "fire" | "box-outline" | "pulse-glow" | "shimmer";
  /** Animation duration in seconds. */
  animationSpeed?: number;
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

interface HeroBox {
  id: string;
  label: string;
  image: string;
  link: string;
}

interface HeroBoxesGroup {
  id: string;
  title: string;
  enabled: boolean;
  boxes: HeroBox[];
}

const AdminLandingPage = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const [deleteTarget, setDeleteTarget] = useState<{ key: string; label: string } | null>(null);

  // ── State ──
  const [logoUrl, setLogoUrl] = useState("");
  const [hero, setHero] = useState({ title: "", subtitle: "", mobile_subtitle: "", images: [] as string[], mobile_images: [] as string[], button_text: "", button_link: "" });
  const [split, setSplit] = useState({ title: "", description: "", image_url: "", button_text: "", button_link: "" });
  const [cta, setCta] = useState({ title: "", description: "", button_text: "", button_link: "" });

  const [toggles, setToggles] = useState<Record<string, boolean>>({
    hero: true,
    marquee: true,
    promos: true,
    split: true,
    newsletter: true,
    cta: true,
    features: true,
    leagues: true,
    customProductSections: true,
    customSections: true,
    heroBoxes: true,
    matchTimer: true,
  });

  const [deleted, setDeleted] = useState<string[]>([]);

  const [promos, setPromos] = useState<{ title: string; subtitle: string; image: string; link: string; buttonText: string }[]>([]);
  const [brandLogos, setBrandLogos] = useState<string[]>([]);
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);
  const [customProductSections, setCustomProductSections] = useState<CustomProductSection[]>([]);
  const [heroBoxes, setHeroBoxes] = useState<HeroBoxesGroup[]>([]);

  // Section ordering — supports granular per-item keys like `cps:<id>`, `cs:<id>`, `hbg:<id>`, `promo:<index>`.
  const [sectionOrder, setSectionOrder] = useState<string[]>([
    "hero", "matchTimer", "marquee", "leagues", "heroBoxes", "promos",
    "customProductSections", "split", "customSections", "features", "newsletter", "cta",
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
        mobile_subtitle: h.mobile_subtitle ?? "",
        images: h.images ?? (h.image_url ? [h.image_url] : []),
        mobile_images: h.mobile_images ?? [],
        button_text: h.button_text ?? "",
        button_link: h.button_link ?? "",
      });
    }
    if (configs.split_section) setSplit(configs.split_section);
    if (configs.cta_section) setCta(configs.cta_section);
    if (configs.logo) setLogoUrl(configs.logo?.url ?? "");
    if (configs.landing_toggles) setToggles((prev) => ({ ...prev, ...configs.landing_toggles }));
    if (configs.landing_deleted) setDeleted(configs.landing_deleted);
    if (configs.landing_promos) setPromos(configs.landing_promos);
    if (configs.brand_logos) setBrandLogos(configs.brand_logos);
    if (configs.landing_custom_sections) setCustomSections(configs.landing_custom_sections);
    if (configs.landing_custom_product_sections) setCustomProductSections(configs.landing_custom_product_sections);
    if (configs.landing_hero_boxes) setHeroBoxes(configs.landing_hero_boxes);
    if (configs.landing_section_order) setSectionOrder(configs.landing_section_order);
  }, [configs]);

  const saveConfigs = async (entries: { key: string; value: any }[]) => {
    const { error } = await (supabase as any)
      .from("site_config")
      .upsert(
        entries.map(({ key, value }) => ({
          key,
          value,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "key" },
      );
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Saved!" });
    qc.invalidateQueries({ queryKey: ["admin-site-config"] });
    qc.invalidateQueries({ queryKey: ["site-config"] });
  };

  const save = (key: string, value: any) => saveConfigs([{ key, value }]);

  const saveToggles = (t: Record<string, boolean>) => { setToggles(t); save("landing_toggles", t); };
  const toggle = (key: string) => saveToggles({ ...toggles, [key]: !toggles[key] });

  const getVisibleSectionState = (key: string) => {
    const nextDeleted = deleted.filter((item) => item !== key);
    const nextOrder = sectionOrder.includes(key) ? sectionOrder : [...sectionOrder, key];
    const nextToggles = { ...toggles, [key]: true };

    return { nextDeleted, nextOrder, nextToggles };
  };

  const saveSectionConfig = (sectionKey: string, configKey: string, value: any) => {
    const { nextDeleted, nextOrder, nextToggles } = getVisibleSectionState(sectionKey);

    setDeleted(nextDeleted);
    setSectionOrder(nextOrder);
    setToggles(nextToggles);

    saveConfigs([
      { key: configKey, value },
      { key: "landing_deleted", value: nextDeleted },
      { key: "landing_section_order", value: nextOrder },
      { key: "landing_toggles", value: nextToggles },
    ]);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const newDeleted = [...deleted, deleteTarget.key];
    setDeleted(newDeleted);
    save("landing_deleted", newDeleted);
    toast({ title: "Block deleted" });
    setDeleteTarget(null);
  };

  // Leagues now managed via Admin → Leagues page (leagues DB table)
  const { data: dbLeagues = [] } = useQuery({
    queryKey: ["admin-leagues"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("leagues").select("*").eq("is_active", true).order("sort_order");
      if (error) throw error;
      return data as { id: string; name: string; slug: string; logo_url: string | null }[];
    },
  });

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
    setCustomSections([
      ...customSections,
      {
        id: crypto.randomUUID(),
        name: "",
        title: "",
        subtitle: "",
        image: "",
        ctaText: "",
        ctaLink: "",
        enabled: true,
      },
    ]);
  };
  const updateCustomSection = (i: number, field: string, val: any) => { const n = [...customSections]; (n[i] as any)[field] = val; setCustomSections(n); };
  const removeCustomSection = (i: number) => setCustomSections(customSections.filter((_, idx) => idx !== i));

  // Custom product section helpers
  const addCustomProductSection = () => {
    setCustomProductSections([...customProductSections, {
      id: crypto.randomUUID(), name: "", title: "", subtitle: "", label: "",
      columns: 4, viewAllLink: "", productIds: [], enabled: true, headerAnimation: "none",
      animationSpeed: 1,
    }]);
  };
  const updateCPS = (i: number, field: string, val: any) => { const n = [...customProductSections]; (n[i] as any)[field] = val; setCustomProductSections(n); };
  const removeCPS = (i: number) => setCustomProductSections(customProductSections.filter((_, idx) => idx !== i));

  // Hero Boxes helpers
  const addHeroBoxGroup = () => {
    setHeroBoxes([
      ...heroBoxes,
      {
        id: crypto.randomUUID(),
        title: "",
        enabled: true,
        boxes: [
          { id: crypto.randomUUID(), label: "", image: "", link: "" },
          { id: crypto.randomUUID(), label: "", image: "", link: "" },
          { id: crypto.randomUUID(), label: "", image: "", link: "" },
        ],
      },
    ]);
  };
  const updateHeroBoxGroup = (i: number, field: keyof HeroBoxesGroup, val: any) => {
    const n = [...heroBoxes];
    (n[i] as any)[field] = val;
    setHeroBoxes(n);
  };
  const removeHeroBoxGroup = (i: number) => setHeroBoxes(heroBoxes.filter((_, idx) => idx !== i));
  const addBoxToGroup = (gi: number) => {
    const n = [...heroBoxes];
    n[gi].boxes = [...(n[gi].boxes ?? []), { id: crypto.randomUUID(), label: "", image: "", link: "" }];
    setHeroBoxes(n);
  };
  const updateBox = (gi: number, bi: number, field: keyof HeroBox, val: string) => {
    const n = [...heroBoxes];
    (n[gi].boxes[bi] as any)[field] = val;
    setHeroBoxes(n);
  };
  const removeBox = (gi: number, bi: number) => {
    const n = [...heroBoxes];
    n[gi].boxes = n[gi].boxes.filter((_, idx) => idx !== bi);
    setHeroBoxes(n);
  };

  /**
   * Reorder using the expanded list so individual custom items can be moved
   * independently. We persist the expanded list back to site_config.
   */
  const moveSection = (key: string, dir: "up" | "down") => {
    const visible = expandedOrder.filter((k) => !isOrderItemHidden(k));
    const idx = visible.indexOf(key);
    if (idx < 0) return;
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= visible.length) return;
    [visible[idx], visible[swapIdx]] = [visible[swapIdx], visible[idx]];
    // Reassemble: hidden items keep their relative position around visible ones
    const hidden = expandedOrder.filter((k) => isOrderItemHidden(k));
    const next = [...visible, ...hidden];
    setSectionOrder(next);
    save("landing_section_order", next);
  };

  const isDeleted = (key: string) => deleted.includes(key);

  const blocks = [
    { key: "hero", label: "Hero Banner" },
    { key: "matchTimer", label: "Match Timer (Upcoming Matches)" },
    { key: "marquee", label: "Brand Marquee" },
    { key: "leagues", label: "League Categories" },
    { key: "heroBoxes", label: "Hero Boxes" },
    { key: "promos", label: "Promo Banners" },
    { key: "customProductSections", label: "Custom Product Sections" },
    { key: "split", label: "Split Promo" },
    { key: "customSections", label: "Custom Sections" },
    { key: "features", label: "Feature Strip" },
    { key: "newsletter", label: "Newsletter" },
    { key: "cta", label: "CTA Banner" },
  ];

  /**
   * Resolve the admin-friendly label for any granular section key.
   * Granular keys look like `cps:<id>`, `cs:<id>`, `hbg:<id>`, `promo:<idx>`.
   */
  const resolveLabel = (key: string): string => {
    if (key.startsWith("cps:")) {
      const item = customProductSections.find((s) => s.id === key.slice(4));
      const name = item?.title || item?.name || "Untitled";
      return `${name} (Custom Product Section)`;
    }
    if (key.startsWith("cs:")) {
      const item = customSections.find((s) => s.id === key.slice(3));
      const name = item?.title || item?.name || "Untitled";
      return `${name} (Custom Section)`;
    }
    if (key.startsWith("hbg:")) {
      const item = heroBoxes.find((g) => g.id === key.slice(4));
      const name = item?.title || "Untitled";
      return `${name} (Hero Boxes Group)`;
    }
    if (key.startsWith("promo:")) {
      const i = parseInt(key.slice(6), 10);
      const item = promos[i];
      const name = item?.title || `Promo ${i + 1}`;
      return `${name} (Promo Banner)`;
    }
    return blocks.find((b) => b.key === key)?.label ?? key;
  };

  /**
   * Build the effective ordered list — expanding legacy group keys into
   * one row per child item, and ensuring every existing item is present.
   */
  const expandedOrder = (() => {
    const out: string[] = [];
    const seen = new Set<string>();
    const push = (k: string) => { if (!seen.has(k)) { seen.add(k); out.push(k); } };

    for (const k of sectionOrder) {
      if (k === "customProductSections") {
        customProductSections.forEach((s) => push(`cps:${s.id}`));
      } else if (k === "customSections") {
        customSections.forEach((s) => push(`cs:${s.id}`));
      } else if (k === "heroBoxes") {
        heroBoxes.forEach((g) => push(`hbg:${g.id}`));
      } else if (k === "promos") {
        promos.forEach((_, i) => push(`promo:${i}`));
      } else {
        push(k);
      }
    }
    // Append any items not yet in order (newly added)
    customProductSections.forEach((s) => push(`cps:${s.id}`));
    customSections.forEach((s) => push(`cs:${s.id}`));
    heroBoxes.forEach((g) => push(`hbg:${g.id}`));
    promos.forEach((_, i) => push(`promo:${i}`));
    return out;
  })();

  /**
   * Determine if a granular/group key is "deleted" (hidden).
   * Legacy `customProductSections` etc. group flag still hides all children.
   */
  const isOrderItemHidden = (key: string) => {
    if (isDeleted(key)) return true;
    if (key.startsWith("cps:") && isDeleted("customProductSections")) return true;
    if (key.startsWith("cs:") && isDeleted("customSections")) return true;
    if (key.startsWith("hbg:") && isDeleted("heroBoxes")) return true;
    if (key.startsWith("promo:") && isDeleted("promos")) return true;
    return false;
  };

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
                  <Switch checked={toggles[b.key] === true} onCheckedChange={() => toggle(b.key)} aria-label={`Toggle ${b.label}`} />
                  <button onClick={() => setDeleteTarget({ key: b.key, label: b.label })} className="text-destructive hover:text-destructive/80 transition-colors" aria-label={`Delete ${b.label}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* ── Section Ordering ── */}
        <Section title="Section Order" desc="Reorder every individual block. Custom items appear separately with their parent type in brackets.">
          {(() => {
            const visible = expandedOrder.filter((k) => !isOrderItemHidden(k));
            return (
              <div className="space-y-1">
                {visible.map((key, idx) => {
                  const label = resolveLabel(key);
                  return (
                    <div key={key} className="flex items-center justify-between p-2 border border-border text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="truncate">{label}</span>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button onClick={() => moveSection(key, "up")} disabled={idx === 0} className="p-1 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label={`Move ${label} up`}>
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => moveSection(key, "down")} disabled={idx === visible.length - 1} className="p-1 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label={`Move ${label} down`}>
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </Section>

        {/* ── Logo ── */}
        <Section title="Website Logo" desc="Upload your store logo.">
          <ImageUpload label="Logo" value={logoUrl} onChange={setLogoUrl} />
          <Button
            onClick={async () => {
              // Convert the uploaded logo to a base64 data URI so it paints
              // instantly on every page (Navbar, Auth, emails) without a
              // network round-trip.
              let base64 = "";
              try {
                if (logoUrl) {
                  const res = await fetch(logoUrl);
                  const blob = await res.blob();
                  base64 = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                  });
                }
              } catch (err) {
                console.warn("Failed to encode logo as base64:", err);
              }
              save("logo", { url: logoUrl, base64 });
            }}
          >
            <Save className="h-4 w-4 mr-2" />Save Logo
          </Button>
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
                  <div><Label>Mobile Subtitle (shown only on phones)</Label><Input value={hero.mobile_subtitle} onChange={(e) => setHero({ ...hero, mobile_subtitle: e.target.value })} placeholder="Leave empty to use the regular subtitle" /></div>
                </div>
                <div>
                  <Label className="mb-2 block">Desktop Hero Media (shown on tablets, laptops & PCs — images, GIFs, videos)</Label>
                  <HeroMediaUpload value={hero.images} onChange={(imgs) => setHero({ ...hero, images: imgs })} folder="hero" />
                </div>
                <div>
                  <Label className="mb-2 block">Mobile Hero Media (shown ONLY on smartphones — leave empty to fall back to desktop)</Label>
                  <HeroMediaUpload value={hero.mobile_images} onChange={(imgs) => setHero({ ...hero, mobile_images: imgs })} folder="hero-mobile" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Button Text</Label><Input value={hero.button_text} onChange={(e) => setHero({ ...hero, button_text: e.target.value })} /></div>
                  <div><Label>Button Link</Label><Input value={hero.button_link} onChange={(e) => setHero({ ...hero, button_link: e.target.value })} placeholder="/category/football" /></div>
                </div>
                <Button onClick={() => saveSectionConfig("hero", "hero", hero)}><Save className="h-4 w-4 mr-2" />Save Hero</Button>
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
                  <Button onClick={() => saveSectionConfig("marquee", "brand_logos", brandLogos)}><Save className="h-4 w-4 mr-2" />Save Logos</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* ── League Categories (read-only, managed via Leagues page) ── */}
          {!isDeleted("leagues") && (
            <AccordionItem value="leagues" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">League Categories</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                <p className="text-sm text-muted-foreground">Leagues are managed from the <Link to="/rtj-admin/leagues" className="underline font-medium text-foreground">Leagues page</Link>. Changes there automatically update this section.</p>
                {dbLeagues.length === 0 && <p className="text-sm text-muted-foreground">No active leagues yet.</p>}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {dbLeagues.map((l) => (
                    <div key={l.id} className="flex flex-col items-center gap-2">
                      <div className="w-16 h-16 rounded-full border-2 border-border overflow-hidden">
                        {l.logo_url ? <img src={l.logo_url} alt={l.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted/50" />}
                      </div>
                      <span className="text-[10px] uppercase tracking-wider text-center">{l.name}</span>
                    </div>
                  ))}
                </div>
                <Link to="/rtj-admin/leagues"><Button variant="outline" size="sm">Manage Leagues</Button></Link>
              </AccordionContent>
            </AccordionItem>
          )}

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
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Label Animation</Label>
                      <select
                        className="w-full h-10 border border-input bg-background px-3 text-sm"
                        value={sec.headerAnimation ?? "none"}
                        onChange={(e) => updateCPS(i, "headerAnimation", e.target.value)}
                        aria-label="Label animation"
                      >
                        <option value="none">None</option>
                        <option value="typewriter">Typewriter</option>
                        <option value="fire">Fire</option>
                        <option value="box-outline">Moving Box Outline</option>
                        <option value="pulse-glow">Pulse Glow</option>
                        <option value="shimmer">Shimmer</option>
                        <option value="glitch">Minimal Glitch</option>
                      </select>
                      <p className="text-xs text-muted-foreground mt-1 font-normal">Adds an attention-grabbing animation to the section header. Choose "None" to disable.</p>
                    </div>
                    <div>
                      <Label>
                        Animation Speed
                        <span className="ml-2 text-muted-foreground font-normal">
                          {Number(sec.animationSpeed ?? 1).toFixed(2)}s
                        </span>
                      </Label>
                      <input
                        type="range"
                        min={0.2}
                        max={6}
                        step={0.1}
                        value={sec.animationSpeed ?? 1}
                        onChange={(e) => updateCPS(i, "animationSpeed", Number(e.target.value))}
                        disabled={(sec.headerAnimation ?? "none") === "none"}
                        className="w-full h-10 accent-foreground disabled:opacity-50"
                        aria-label="Animation speed in seconds"
                      />
                      <p className="text-[11px] text-muted-foreground font-normal mt-1">
                        Lower = faster. Disabled when animation is "None".
                      </p>
                    </div>
                  </div>
                  {/* Live preview — re-keyed on animation/speed/label/title so the effect restarts on change. */}
                  <div className="border border-dashed border-border bg-secondary/40 px-4 py-6 mt-1">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Live Preview</span>
                      <button
                        type="button"
                        onClick={() => updateCPS(i, "_previewNonce", Date.now())}
                        className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors"
                        aria-label="Replay animation"
                      >
                        Replay
                      </button>
                    </div>
                    {sec.label && (
                      <p className="uppercase tracking-[0.3em] text-muted-foreground mb-1 font-normal text-[clamp(0.7rem,1.2vw,1rem)]">
                        <AnimatedText
                          key={`l-${sec.headerAnimation ?? "none"}-${sec.animationSpeed ?? 1}-${sec.label}-${(sec as any)._previewNonce ?? 0}`}
                          text={sec.label}
                          animation={(sec.headerAnimation ?? "none") as LabelAnimationKind}
                          speed={typeof sec.animationSpeed === "number" ? sec.animationSpeed : undefined}
                        />
                      </p>
                    )}
                    <h2 className="text-2xl font-normal">
                      <AnimatedText
                        key={`t-${sec.headerAnimation ?? "none"}-${sec.animationSpeed ?? 1}-${sec.title || sec.name}-${(sec as any)._previewNonce ?? 0}`}
                        text={sec.title || sec.name || "Your section title"}
                        animation={(sec.headerAnimation ?? "none") as LabelAnimationKind}
                        speed={typeof sec.animationSpeed === "number" ? sec.animationSpeed : undefined}
                      />
                    </h2>
                  </div>
                  <ProductPicker label="Products" selectedIds={sec.productIds} onChange={(ids) => updateCPS(i, "productIds", ids)} />
                </div>
              ))}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={addCustomProductSection}><Plus className="h-3 w-3 mr-1" />Add Product Section</Button>
                  <Button onClick={() => saveSectionConfig(
                    "customProductSections",
                    "landing_custom_product_sections",
                    customProductSections.map(({ _previewNonce, ...rest }: any) => rest),
                  )}>
                    <Save className="h-4 w-4 mr-2" />Save Custom Product Sections
                  </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ── Hero Boxes ── */}
          {!isDeleted("heroBoxes") && (
            <AccordionItem value="hero-boxes" className="border border-border px-4">
              <AccordionTrigger className="text-sm font-medium">Hero Boxes (Title + 3 Image Cards)</AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                <p className="text-xs text-muted-foreground font-normal">
                  Create promotional boxes like "WORLD CUP VIBES" with a section title and image cards (e.g. Player / Fan / Kids).
                </p>
                {heroBoxes.map((group, gi) => (
                  <div key={group.id} className="border border-border p-4 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{group.title || `Hero Box Group ${gi + 1}`}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={group.enabled}
                          onCheckedChange={(v) => updateHeroBoxGroup(gi, "enabled", v)}
                          aria-label={`Toggle ${group.title}`}
                        />
                        <Button variant="ghost" size="sm" onClick={() => removeHeroBoxGroup(gi)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label>Section Title</Label>
                      <Input
                        value={group.title}
                        onChange={(e) => updateHeroBoxGroup(gi, "title", e.target.value)}
                        placeholder="WORLD CUP VIBES"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label>Boxes</Label>
                      {group.boxes.map((box, bi) => (
                        <div key={box.id} className="border border-border/60 p-3 space-y-2 bg-muted/20">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Box {bi + 1}</span>
                            <Button variant="ghost" size="sm" onClick={() => removeBox(gi, bi)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-xs">Label</Label>
                              <Input
                                value={box.label}
                                onChange={(e) => updateBox(gi, bi, "label", e.target.value)}
                                placeholder="PLAYER EDITION"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Link</Label>
                              <Input
                                value={box.link}
                                onChange={(e) => updateBox(gi, bi, "link", e.target.value)}
                                placeholder="/category/world-cup?attribute=player"
                              />
                            </div>
                          </div>
                          <ImageUpload
                            label="Box Image"
                            value={box.image}
                            onChange={(url) => updateBox(gi, bi, "image", url)}
                          />
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => addBoxToGroup(gi)}>
                        <Plus className="h-3 w-3 mr-1" />Add Box
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={addHeroBoxGroup}>
                    <Plus className="h-3 w-3 mr-1" />Add Hero Box Group
                  </Button>
                  <Button onClick={() => saveSectionConfig("heroBoxes", "landing_hero_boxes", heroBoxes)}>
                    <Save className="h-4 w-4 mr-2" />Save Hero Boxes
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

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
                  <Button onClick={() => saveSectionConfig("promos", "landing_promos", promos)}><Save className="h-4 w-4 mr-2" />Save Promos</Button>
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
                <Button onClick={() => saveSectionConfig("split", "split_section", split)}><Save className="h-4 w-4 mr-2" />Save Split</Button>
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
                <Button onClick={() => saveSectionConfig("cta", "cta_section", cta)}><Save className="h-4 w-4 mr-2" />Save CTA</Button>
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
                <Button onClick={() => saveSectionConfig("customSections", "landing_custom_sections", customSections)}>
                  <Save className="h-4 w-4 mr-2" />Save Custom Sections
                </Button>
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
