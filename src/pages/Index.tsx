import HeroSection from "@/components/HeroSection";
import ProductCarousel from "@/components/ProductCarousel";
import BrandMarquee from "@/components/landing/BrandMarquee";
import FeaturedCollections from "@/components/landing/FeaturedCollections";
import PromoSection from "@/components/landing/PromoSection";
import FeatureStrip from "@/components/landing/FeatureStrip";
import TrendingProducts from "@/components/landing/TrendingProducts";
import PromoBanner from "@/components/landing/PromoBanner";
import CtaBanner from "@/components/landing/CtaBanner";
import { useProducts } from "@/hooks/useProducts";

const Index = () => {
  const { data: products = [] } = useProducts();
  const newArrivals = products.slice(0, 10);

  return (
    <div className="animate-fade-in">
      <HeroSection />
      <BrandMarquee />
      <ProductCarousel title="New Arrivals" products={newArrivals} />
      <FeaturedCollections />
      <PromoSection />
      <FeatureStrip />
      <TrendingProducts />
      <PromoBanner />
      <CtaBanner />
    </div>
  );
};

export default Index;
