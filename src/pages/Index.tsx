import { lazy, Suspense } from "react";
import HeroBanner from "@/components/landing/HeroBanner";
import FeaturedCollections from "@/components/landing/FeaturedCollections";
import MatchTimer from "@/components/landing/MatchTimer";
import Defer from "@/components/Defer";

// Below-the-fold sections — lazy-loaded to shrink initial JS bundle.
const BrandMarquee = lazy(() => import("@/components/landing/BrandMarquee"));
const LeagueCategories = lazy(() => import("@/components/landing/LeagueCategories"));
const ProductSection = lazy(() => import("@/components/landing/ProductSection"));
const PromoBanners = lazy(() => import("@/components/landing/PromoBanners"));
const PromoSection = lazy(() => import("@/components/landing/PromoSection"));
const FeatureStrip = lazy(() => import("@/components/landing/FeatureStrip"));
const NewsletterSection = lazy(() => import("@/components/landing/NewsletterSection"));
const CtaBanner = lazy(() => import("@/components/landing/CtaBanner"));
const SiteLinks = lazy(() => import("@/components/landing/SiteLinks"));
const CustomSection = lazy(() => import("@/components/landing/CustomSection"));
const HeroBoxes = lazy(() => import("@/components/landing/HeroBoxes"));
import { useProducts } from "@/hooks/useProducts";
import { useLandingConfig } from "@/hooks/useLandingConfig";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

const DEFAULT_ORDER = [
  "hero", "categories", "matchTimer", "marquee", "leagues", "heroBoxes", "promos", "customProductSections", "split", "customSections", "features", "newsletter", "cta",
];

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: cfg, isLoading: cfgLoading } = useLandingConfig();
  const { data: seo } = useSEOConfig("home");

  const homeLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Roll The Jersey",
      "url": BASE_URL,
      "description": seo?.description || "Premium sports jerseys — football, cricket, basketball & retro kits.",
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${BASE_URL}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "itemListElement": [
        { "@type": "SiteNavigationElement", "position": 1, "name": "Shop All Jerseys", "url": `${BASE_URL}/shop` },
        { "@type": "SiteNavigationElement", "position": 2, "name": "Football Jerseys", "url": `${BASE_URL}/category/football` },
        { "@type": "SiteNavigationElement", "position": 3, "name": "Away Kits", "url": `${BASE_URL}/category/away-kits` },
        { "@type": "SiteNavigationElement", "position": 4, "name": "Home Kits", "url": `${BASE_URL}/category/home-kits` },
        { "@type": "SiteNavigationElement", "position": 5, "name": "Retro Classic", "url": `${BASE_URL}/category/retro-classic` },
        { "@type": "SiteNavigationElement", "position": 6, "name": "Contact Us", "url": `${BASE_URL}/pages/contact` },
      ],
    },
  ];

  const toggles = cfg?.toggles ?? {};
  const picks = cfg?.products ?? {};
  const deleted = cfg?.deleted ?? [];
  const rawOrder = cfg?.sectionOrder ?? DEFAULT_ORDER;
  // Ensure "categories" appears before "hero" (mobile-only category strip
  // sits above the hero banner) and "matchTimer" appears right after hero.
  let order = [...rawOrder];
  if (!order.includes("categories")) order = ["categories", ...order];
  // Move categories to be before hero
  const catIdx = order.indexOf("categories");
  const heroIdx0 = order.indexOf("hero");
  if (catIdx > -1 && heroIdx0 > -1 && catIdx > heroIdx0) {
    order.splice(catIdx, 1);
    order.splice(order.indexOf("hero"), 0, "categories");
  }
  if (!order.includes("matchTimer")) {
    const hIdx = order.indexOf("hero");
    order = [...order.slice(0, hIdx + 1), "matchTimer", ...order.slice(hIdx + 1)];
  }

  const show = (key: string) => !deleted.includes(key) && toggles[key] === true;

  const customSections = (cfg?.customSections ?? []).filter((s: any) => s.enabled);
  const customProductSections = (cfg?.customProductSections ?? []).filter((s: any) => s.enabled);
  const heroBoxesGroups = (cfg?.heroBoxes ?? []) as any[];
  const promosList = (cfg?.promos ?? []) as any[];

  // Expand legacy group keys ("customProductSections", "promos", "heroBoxes",
  // "customSections") into per-item granular keys so admins can reorder each
  // entry independently. Anything else passes through.
  const expandedOrder: string[] = (() => {
    const out: string[] = [];
    const seen = new Set<string>();
    const push = (k: string) => { if (!seen.has(k)) { seen.add(k); out.push(k); } };
    for (const k of order) {
      if (k === "customProductSections") customProductSections.forEach((s: any) => push(`cps:${s.id}`));
      else if (k === "customSections") customSections.forEach((s: any) => push(`cs:${s.id}`));
      else if (k === "heroBoxes") heroBoxesGroups.forEach((g: any) => push(`hbg:${g.id}`));
      else if (k === "promos") promosList.forEach((_: any, i: number) => push(`promo:${i}`));
      else push(k);
    }
    // Append items not yet ordered
    customProductSections.forEach((s: any) => push(`cps:${s.id}`));
    customSections.forEach((s: any) => push(`cs:${s.id}`));
    heroBoxesGroups.forEach((g: any) => push(`hbg:${g.id}`));
    promosList.forEach((_: any, i: number) => push(`promo:${i}`));
    return out;
  })();

  const renderSection = (key: string) => {
    // Granular per-item keys
    if (key.startsWith("cps:")) {
      if (!show("customProductSections")) return null;
      const s = customProductSections.find((x: any) => x.id === key.slice(4));
      if (!s) return null;
      const sectionProducts = products.filter((p) => s.productIds?.includes(p.id));
      return (
        <ProductSection
          key={key}
          label={s.label}
          title={s.title || s.name}
          products={sectionProducts}
          viewAllLink={s.viewAllLink}
          columns={s.columns ?? 4}
          labelAnimation={s.headerAnimation ?? "none"}
          animationSpeed={typeof s.animationSpeed === "number" ? s.animationSpeed : undefined}
        />
      );
    }
    if (key.startsWith("cs:")) {
      if (!show("customSections")) return null;
      const s = customSections.find((x: any) => x.id === key.slice(3));
      if (!s) return null;
      return <CustomSection key={key} title={s.title || s.name} subtitle={s.subtitle} image={s.image} ctaText={s.ctaText} ctaLink={s.ctaLink} />;
    }
    if (key.startsWith("hbg:")) {
      if (!show("heroBoxes")) return null;
      const g = heroBoxesGroups.find((x: any) => x.id === key.slice(4));
      if (!g) return null;
      return <HeroBoxes key={key} groups={[g]} />;
    }
    if (key.startsWith("promo:")) {
      if (!show("promos")) return null;
      const i = parseInt(key.slice(6), 10);
      const p = promosList[i];
      if (!p) return null;
      return <PromoBanners key={key} promos={[p]} />;
    }
    switch (key) {
      case "hero": return show("hero") ? <HeroBanner key={key} /> : null;
      case "categories": return <FeaturedCollections key={key} />;
      case "matchTimer": return (!deleted.includes("matchTimer") && toggles.matchTimer !== false) ? <MatchTimer key={key} /> : null;
      case "marquee": return show("marquee") ? <BrandMarquee key={key} logos={cfg?.brandLogos} /> : null;
      case "leagues": return show("leagues") ? <LeagueCategories key={key} /> : null;
      // Legacy group keys are now expanded into individual entries above and
      // therefore intentionally render nothing here to avoid duplicates.
      case "heroBoxes": return null;
      case "promos": return null;
      case "split": return show("split") ? <PromoSection key={key} /> : null;
      case "customProductSections": return null;
      case "customSections": return null;
      case "features": return show("features") ? <FeatureStrip key={key} /> : null;
      case "newsletter": return show("newsletter") ? <NewsletterSection key={key} /> : null;
      case "cta": return show("cta") ? <CtaBanner key={key} /> : null;
      default: return null;
    }
  };

  return (
    <div className="animate-fade-in">
      <SEOHead
        title={seo?.title}
        description={seo?.description || "Roll with Style, Wear the Jersey! Shop premium football, cricket, basketball & retro jerseys in Bangladesh."}
        keywords={seo?.keywords || "jersey, football jersey, sports jersey, cricket jersey, Bangladesh jersey shop"}
        image={seo?.ogImage}
        url={seo?.canonicalUrl || "/"}
        jsonLd={homeLd}
      />
      {cfgLoading && !cfg ? (
        // Skeleton placeholder while landing config loads — prevents blank flash
        <>
          <div className="w-full bg-secondary/40 animate-pulse" style={{ aspectRatio: "16/7", minHeight: 360 }} />
          <div className="container mx-auto px-4 py-10 space-y-4">
            <div className="h-6 w-48 bg-secondary/40 animate-pulse rounded" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-secondary/40 animate-pulse rounded" />
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <Suspense fallback={null}>
            {expandedOrder.map((key: string, idx: number) => {
              const node = renderSection(key);
              if (!node) return null;
              // Render the first two sections eagerly (above-the-fold). Defer
              // the rest so we don't pay paint/layout cost until they scroll
              // near the viewport — major mobile LCP/TBT win.
              if (idx < 2) return node;
              return <Defer key={key}>{node}</Defer>;
            })}
            <Defer>
              <SiteLinks />
            </Defer>
          </Suspense>
        </>
      )}
    </div>
  );
};

export default Index;
