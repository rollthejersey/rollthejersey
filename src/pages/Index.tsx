import HeroBanner from "@/components/landing/HeroBanner";
import BrandMarquee from "@/components/landing/BrandMarquee";
import LeagueCategories from "@/components/landing/LeagueCategories";
import ProductSection from "@/components/landing/ProductSection";
import PromoBanners from "@/components/landing/PromoBanners";
import PromoSection from "@/components/landing/PromoSection";
import FeatureStrip from "@/components/landing/FeatureStrip";
import ProductCarousel from "@/components/ProductCarousel";
import NewsletterSection from "@/components/landing/NewsletterSection";
import CtaBanner from "@/components/landing/CtaBanner";
import CustomSection from "@/components/landing/CustomSection";
import { useProducts } from "@/hooks/useProducts";
import { useLandingConfig } from "@/hooks/useLandingConfig";

const DEFAULT_ORDER = [
  "hero", "marquee", "leagues", "offers", "promos", "newArrivals",
  "bestSeller", "exclusives", "split", "featured", "retro",
  "customProductSections", "customSections", "features", "newsletter", "cta",
];

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: cfg } = useLandingConfig();

  const toggles = cfg?.toggles ?? {};
  const picks = cfg?.products ?? {};
  const deleted = cfg?.deleted ?? [];
  const order = cfg?.sectionOrder ?? DEFAULT_ORDER;

  const show = (key: string) => !deleted.includes(key) && toggles[key] !== false;

  // Only show products explicitly picked via admin — no fallback slices
  const byIds = (ids: string[] | undefined) => {
    if (ids && ids.length > 0) return products.filter((p) => ids.includes(p.id));
    return [];
  };

  const offersProducts = byIds(picks.offers);
  const bestSellers = byIds(picks.bestSeller);
  const exclusives = byIds(picks.exclusives);
  const featured = byIds(picks.featured);
  const retro = byIds(picks.retro);
  const newArrivals = byIds(picks.newArrivals);

  const customSections = (cfg?.customSections ?? []).filter((s: any) => s.enabled);
  const customProductSections = (cfg?.customProductSections ?? []).filter((s: any) => s.enabled);

  const renderSection = (key: string) => {
    switch (key) {
      case "hero": return show("hero") ? <HeroBanner key={key} /> : null;
      case "marquee": return show("marquee") ? <BrandMarquee key={key} logos={cfg?.brandLogos} /> : null;
      case "leagues": return show("leagues") ? <LeagueCategories key={key} leagues={cfg?.leagues} /> : null;
      case "offers": return show("offers") && offersProducts.length > 0 ? (
        <ProductSection key={key} title="Offers Corner" products={offersProducts} viewAllLink="/category/football" columns={4} />
      ) : null;
      case "promos": return show("promos") ? <PromoBanners key={key} promos={cfg?.promos} /> : null;
      case "newArrivals": return show("newArrivals") && newArrivals.length > 0 ? <ProductCarousel key={key} title="New Arrivals" products={newArrivals} /> : null;
      case "bestSeller": return show("bestSeller") && bestSellers.length > 0 ? (
        <ProductSection key={key} title="Best Seller" products={bestSellers} viewAllLink="/category/football" columns={4} />
      ) : null;
      case "exclusives": return show("exclusives") && exclusives.length > 0 ? (
        <ProductSection key={key} title="Exclusives" products={exclusives} viewAllLink="/category/football" columns={3} />
      ) : null;
      case "split": return show("split") ? <PromoSection key={key} /> : null;
      case "featured": return show("featured") && featured.length > 0 ? (
        <ProductSection key={key} title="Featured Collection" products={featured} viewAllLink="/category/football" columns={4} />
      ) : null;
      case "retro": return show("retro") && retro.length > 0 ? (
        <ProductSection key={key} title="Retro Classic" products={retro} viewAllLink="/category/retro" columns={3} />
      ) : null;
      case "customProductSections":
        return customProductSections.map((sec: any) => {
          const sectionProducts = products.filter(p => sec.productIds?.includes(p.id));
          if (sectionProducts.length === 0) return null;
          return (
            <ProductSection
              key={sec.id}
              label={sec.label}
              title={sec.title}
              products={sectionProducts}
              viewAllLink={sec.viewAllLink}
              columns={sec.columns ?? 4}
            />
          );
        });
      case "customSections":
        return customSections.map((sec: any) => (
          <CustomSection key={sec.id} title={sec.title} subtitle={sec.subtitle} image={sec.image} ctaText={sec.ctaText} ctaLink={sec.ctaLink} />
        ));
      case "features": return show("features") ? <FeatureStrip key={key} /> : null;
      case "newsletter": return show("newsletter") ? <NewsletterSection key={key} /> : null;
      case "cta": return show("cta") ? <CtaBanner key={key} /> : null;
      default: return null;
    }
  };

  return (
    <div className="animate-fade-in">
      {order.map((key: string) => renderSection(key))}
    </div>
  );
};

export default Index;
