import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import HeroSection from "@/components/HeroSection";
import ProductCarousel from "@/components/ProductCarousel";
import { useProducts, useCategories } from "@/hooks/useProducts";

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: categories = [] } = useCategories();

  const featured = products.slice(0, 8);

  return (
    <div className="animate-fade-in">
      <HeroSection />

      {/* Featured Products */}
      <ProductCarousel title="New Arrivals" products={featured} />

      {/* 50/50 Split */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
            <div className="aspect-square md:aspect-auto">
              <img
                src="https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800&q=80"
                alt="Retro collection"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="flex flex-col justify-center p-8 md:p-16 bg-secondary">
              <h2 className="mb-4">Retro Classics</h2>
              <p className="text-muted-foreground font-light mb-6 max-w-md">
                Relive legendary moments with our curated collection of vintage jerseys from the golden eras of football.
              </p>
              <Link to="/category/retro">
                <Button arrow>Explore Retro</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Category Grid — 1/3 + 2/3 */}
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
          <h2 className="text-background mb-4">Join the Club</h2>
          <p className="font-light text-background/70 mb-8 max-w-lg mx-auto">
            Create your account to track orders, save your favorites, and get early access to drops.
          </p>
          <Link to="/auth">
            <Button className="bg-background text-foreground hover:bg-background/90" arrow>
              Create Account
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Index;
