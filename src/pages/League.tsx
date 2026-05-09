import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ProductGrid from "@/components/ProductGrid";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useMemo } from "react";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

const League = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: seo } = useSEOConfig("league", slug);
  const [sort, setSort] = useState("newest");

  const { data: league, isLoading: leagueLoading, isError: leagueError } = useQuery({
    queryKey: ["league", slug],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("leagues")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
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

  if (!leagueLoading && (!league || leagueError)) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <SEOHead
          title="League Not Found"
          description="This league does not exist or has been removed."
          noindex
        />
        <h1 className="text-2xl uppercase tracking-[0.2em] mb-3">League Not Found</h1>
        <p className="text-sm text-muted-foreground mb-6">
          This league is no longer available.
        </p>
        <a href="/shop" className="text-sm uppercase tracking-widest underline">
          Browse the Shop
        </a>
      </div>
    );
  }

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
        { "@type": "ListItem", "position": 2, "name": "Leagues", "item": `${BASE_URL}/shop` },
        { "@type": "ListItem", "position": 3, "name": title, "item": `${BASE_URL}/league/${slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `${title} Jerseys`,
      "url": `${BASE_URL}/league/${slug}`,
      "description": `Browse all ${title} football jerseys at Roll The Jersey. Authentic team kits with fast delivery in Bangladesh.`,
    },
  ];

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 animate-fade-in">
      <SEOHead
        title={seo?.title || `${title} Jerseys`}
        description={seo?.description || `Shop official ${title} jerseys & team kits at Roll The Jersey. Premium quality, fast Bangladesh delivery.`}
        keywords={seo?.keywords || `${title} jersey, ${title} kit, ${title} football jersey, buy ${title} jersey Bangladesh`}
        url={seo?.canonicalUrl || `/league/${slug}`}
        image={seo?.ogImage || league?.logo_url || undefined}
        imageAlt={`${title} league jerseys`}
        jsonLd={ld}
      />
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="text-muted-foreground uppercase tracking-wide mb-1 text-[clamp(0.65rem,1.2vw,0.875rem)] font-normal"
          >
            <ol className="flex flex-wrap items-center gap-1">
              <li><Link to="/" className="hover:text-foreground transition-colors duration-300">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link to="/shop" className="hover:text-foreground transition-colors duration-300">Shop</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-foreground">{title}</li>
            </ol>
          </nav>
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
