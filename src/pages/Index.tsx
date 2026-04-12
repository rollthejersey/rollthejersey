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

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: cfg } = useLandingConfig();

  const toggles = cfg?.toggles ?? {};
  const picks = cfg?.products ?? {};
  const deleted = cfg?.deleted ?? [];

  const show = (key: string) => !deleted.includes(key) && toggles[key] !== false;

  // Helper: get products by IDs, fallback to slice
  const byIds = (ids: string[] | undefined, fallbackSlice: [number, number]) => {
    if (ids && ids.length > 0) {
      return products.filter((p) => ids.includes(p.id));
    }
    return products.slice(fallbackSlice[0], fallbackSlice[1]);
  };

  const offersProducts = byIds(picks.offers, [0, 4]).length > 0
    ? byIds(picks.offers, [0, 4])
    : products.filter((p) => p.compare_price && p.compare_price > p.price).slice(0, 4);
  const bestSellers = byIds(picks.bestSeller, [0, 4]);
  const exclusives = byIds(picks.exclusives, [4, 7]);
  const featured = byIds(picks.featured, [0, 8]);
  const retro = byIds(picks.retro, [2, 5]);
  const newArrivals = products.slice(0, 10);

  const customSections = (cfg?.customSections ?? []).filter((s: any) => s.enabled);

  return (
    <div className="animate-fade-in">
      {show("hero") && <HeroBanner />}
      {show("marquee") && <BrandMarquee logos={cfg?.brandLogos} />}

      {show("leagues") && <LeagueCategories leagues={cfg?.leagues} />}

      {show("offers") && (
        <ProductSection
          label="💸 Deals"
          title="Offers Corner"
          products={offersProducts.length > 0 ? offersProducts : products.slice(0, 4)}
          viewAllLink="/category/football"
          columns={4}
        />
      )}

      {show("promos") && <PromoBanners promos={cfg?.promos} />}

      {show("newArrivals") && <ProductCarousel title="New Arrivals" products={newArrivals} />}

      {show("bestSeller") && (
        <ProductSection
          label="🔥 Popular"
          title="Best Seller"
          products={bestSellers}
          viewAllLink="/category/football"
          columns={4}
        />
      )}

      {show("exclusives") && (
        <ProductSection
          label="🎯 Limited"
          title="Exclusives"
          products={exclusives}
          viewAllLink="/category/football"
          columns={3}
        />
      )}

      {show("split") && <PromoSection />}

      {show("featured") && (
        <ProductSection
          label="🎒 Curated"
          title="Featured Collection"
          products={featured}
          viewAllLink="/category/football"
          columns={4}
        />
      )}

      {show("retro") && (
        <ProductSection
          label="🕰 Vintage"
          title="Retro Classic"
          products={retro}
          viewAllLink="/category/retro"
          columns={3}
        />
      )}

      {/* Custom Sections */}
      {customSections.map((sec: any) => (
        <CustomSection
          key={sec.id}
          title={sec.title}
          subtitle={sec.subtitle}
          image={sec.image}
          ctaText={sec.ctaText}
          ctaLink={sec.ctaLink}
        />
      ))}

      {show("features") && <FeatureStrip />}
      {show("newsletter") && <NewsletterSection />}
      {show("cta") && <CtaBanner />}
    </div>
  );
};

export default Index;
