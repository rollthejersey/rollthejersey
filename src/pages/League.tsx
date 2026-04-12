import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ProductGrid from "@/components/ProductGrid";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useMemo } from "react";

const League = () => {
  const { slug } = useParams<{ slug: string }>();
  const [sort, setSort] = useState("newest");

  const { data: league } = useQuery({
    queryKey: ["league", slug],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("leagues")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as { id: string; name: string; slug: string; logo_url: string | null };
    },
    enabled: !!slug,
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["league-products", league?.name],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, category:categories(name, slug)")
        .eq("is_active", true)
        .eq("league", league!.name)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!league?.name,
  });

  const sorted = useMemo(() => {
    const arr = [...products];
    if (sort === "price-asc") arr.sort((a: any, b: any) => a.price - b.price);
    else if (sort === "price-desc") arr.sort((a: any, b: any) => b.price - a.price);
    return arr;
  }, [products, sort]);

  const title = league?.name ?? slug ?? "";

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
        <p className="text-muted-foreground text-center py-16">No products found in this league.</p>
      ) : (
        <ProductGrid products={sorted as any} />
      )}
    </div>
  );
};

export default League;
