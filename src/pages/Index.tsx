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
import { useProducts } from "@/hooks/useProducts";
import { useLandingConfig } from "@/hooks/useLandingConfig";

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: cfg } = useLandingConfig();

  const toggles = cfg?.toggles ?? {};
  const picks = cfg?.products ?? {};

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

  return (
    <div className="animate-fade-in">
      <HeroBanner />
      <BrandMarquee logos={cfg?.brandLogos} />

      {toggles.leagues !== false && <LeagueCategories leagues={cfg?.leagues} />}

      {toggles.offers !== false && (
        <ProductSection
          label="💸 Deals"
          title="Offers Corner"
          products={offersProducts.length > 0 ? offersProducts : products.slice(0, 4)}
          viewAllLink="/category/football"
          columns={4}
        />
      )}

      <PromoBanners promos={cfg?.promos} />

      <ProductCarousel title="New Arrivals" products={newArrivals} />

      {toggles.bestSeller !== false && (
        <ProductSection
          label="🔥 Popular"
          title="Best Seller"
          products={bestSellers}
          viewAllLink="/category/football"
          columns={4}
        />
      )}

      {toggles.exclusives !== false && (
        <ProductSection
          label="🎯 Limited"
          title="Exclusives"
          products={exclusives}
          viewAllLink="/category/football"
          columns={3}
        />
      )}

      <PromoSection />

      {toggles.featured !== false && (
        <ProductSection
          label="🎒 Curated"
          title="Featured Collection"
          products={featured}
          viewAllLink="/category/football"
          columns={4}
        />
      )}

      {toggles.retro !== false && (
        <ProductSection
          label="🕰 Vintage"
          title="Retro Classic"
          products={retro}
          viewAllLink="/category/retro"
          columns={3}
        />
      )}

      <FeatureStrip />
      <NewsletterSection />
      <CtaBanner />
    </div>
  );
};

export default Index;
