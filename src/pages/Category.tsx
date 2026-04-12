import { useParams } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import ProductGrid from "@/components/ProductGrid";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useMemo } from "react";

const Category = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: products = [], isLoading } = useProducts(slug);
  const [sort, setSort] = useState("newest");

  const sorted = useMemo(() => {
    const arr = [...products];
    if (sort === "price-asc") arr.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") arr.sort((a, b) => b.price - a.price);
    return arr;
  }, [products, sort]);

  const title = slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : "All";

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <div>
          <p className="text-muted-foreground uppercase tracking-wide mb-1 text-[clamp(0.65rem,1.2vw,0.875rem)] font-normal">Home / {title}</p>
          <h1 className="text-[clamp(1.1rem,3vw,2.25rem)]">{title} Jerseys</h1>
        </div>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="price-asc">Price: Low to High</SelectItem>
            <SelectItem value="price-desc">Price: High to Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square bg-secondary animate-pulse" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <p className="text-muted-foreground text-center py-16">No products found in this category.</p>
      ) : (
        <ProductGrid products={sorted} />
      )}
    </div>
  );
};

export default Category;
