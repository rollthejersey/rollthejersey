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

const Index = () => {
  const { data: products = [] } = useProducts();

  // Slice products into different sections
  // In production these would be filtered by tags/categories
  const newArrivals = products.slice(0, 10);
  const offersCorner = products.filter((p) => p.compare_price && p.compare_price > p.price).slice(0, 4);
  const bestSellers = products.slice(0, 4);
  const exclusives = products.slice(4, 7);
  const featured = products.slice(0, 8);
  const retro = products.slice(2, 5);

  return (
    <div className="animate-fade-in">
      {/* Hero / Promo Banner */}
      <HeroBanner />

      {/* Brand Marquee */}
      <BrandMarquee />

      {/* League Categories */}
      <LeagueCategories />

      {/* Offers Corner */}
      <ProductSection
        label="💸 Deals"
        title="Offers Corner"
        products={offersCorner.length > 0 ? offersCorner : products.slice(0, 4)}
        viewAllLink="/category/football"
        columns={4}
      />

      {/* Best Deal Banners */}
      <PromoBanners />

      {/* New Arrivals Carousel */}
      <ProductCarousel title="New Arrivals" products={newArrivals} />

      {/* Best Seller */}
      <ProductSection
        label="🔥 Popular"
        title="Best Seller"
        products={bestSellers}
        viewAllLink="/category/football"
        columns={4}
      />

      {/* Exclusives */}
      <ProductSection
        label="🎯 Limited"
        title="Exclusives"
        products={exclusives}
        viewAllLink="/category/football"
        columns={3}
      />

      {/* 50/50 Promo Split */}
      <PromoSection />

      {/* Featured Collection */}
      <ProductSection
        label="🎒 Curated"
        title="Featured Collection"
        products={featured}
        viewAllLink="/category/football"
        columns={4}
      />

      {/* Retro Classic */}
      <ProductSection
        label="🕰 Vintage"
        title="Retro Classic"
        products={retro}
        viewAllLink="/category/retro"
        columns={3}
      />

      {/* Feature Strip */}
      <FeatureStrip />

      {/* Newsletter */}
      <NewsletterSection />

      {/* CTA */}
      <CtaBanner />
    </div>
  );
};

export default Index;
