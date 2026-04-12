import { Link } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";

const TrendingProducts = () => {
  const { data: products = [] } = useProducts();
  const trending = products.slice(0, 8);

  if (trending.length === 0) return null;

  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">Trending Now</p>
            <h2 className="text-[clamp(1.25rem,3vw,2.25rem)]">Popular Picks</h2>
          </div>
          <Link
            to="/category/football"
            className="hidden sm:inline-block text-xs uppercase tracking-[0.2em] border-b border-foreground pb-1 hover:text-muted-foreground transition-colors font-normal"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {trending.map((p) => (
            <ProductCard
              key={p.id}
              id={p.id}
              name={p.name}
              slug={p.slug}
              brand={p.brand}
              price={p.price}
              comparePrice={p.compare_price}
              image={p.images?.[0] as string ?? "/placeholder.svg"}
              images={p.images as string[]}
              stock={p.stock}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrendingProducts;
