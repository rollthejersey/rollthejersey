import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import HeroSection from "@/components/HeroSection";
import ProductCarousel from "@/components/ProductCarousel";
import { useProducts, useCategories } from "@/hooks/useProducts";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: categories = [] } = useCategories();
  const { data: splitData } = useSiteConfig("split_section");
  const { data: ctaData } = useSiteConfig("cta_section");

  const split = (splitData as any) ?? { title: "Retro Classics", description: "Relive legendary moments with our curated collection of vintage jerseys from the golden eras of football.", image_url: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800&q=80", button_text: "Explore Retro", button_link: "/category/retro" };
  const cta = (ctaData as any) ?? { title: "Join the Club", description: "Create your account to track orders, save your favorites, and get early access to drops.", button_text: "Create Account", button_link: "/auth" };

  const featured = products.slice(0, 8);

  return (
    <div className="animate-fade-in">
      <HeroSection />
      <ProductCarousel title="New Arrivals" products={featured} />

      {/* 50/50 Split */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
            <div className="aspect-square md:aspect-auto">
              <img src={split.image_url} alt={split.title} className="w-full h-full object-cover" loading="lazy" />
            </div>
            <div className="flex flex-col justify-center p-8 md:p-16 bg-secondary">
              <h2 className="mb-4">{split.title}</h2>
              <p className="text-muted-foreground mb-6 max-w-md font-normal text-lg">{split.description}</p>
              <Link to={split.button_link}>
                <Button arrow>{split.button_text}</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Category Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-8">Shop by Category</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            {categories.map((cat) => (
              <Link key={cat.id} to={`/category/${cat.slug}`} className="group relative aspect-[4/5] overflow-hidden bg-secondary">
                {cat.image_url && (
                  <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" loading="lazy" />
                )}
                <div className="absolute inset-0 bg-foreground/30 flex items-end p-6">
                  <span className="text-background text-lg font-medium uppercase tracking-wider">{cat.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Full-width CTA */}
      <section className="py-16 bg-foreground text-background">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-background mb-4">{cta.title}</h2>
          <p className="text-background/70 mb-8 max-w-lg mx-auto font-normal">{cta.description}</p>
          <Link to={cta.button_link}>
            <Button className="bg-background text-foreground hover:bg-background/90" arrow>
              {cta.button_text}
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Index;
