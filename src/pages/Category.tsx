import { useParams } from "react-router-dom";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";
import ProductCardSkeleton from "@/components/ProductCardSkeleton";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useMemo, useCallback, useEffect } from "react";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

const PAGE_SIZE = 24;
const SKELETON_COUNT = 8;

const Category = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: seo } = useSEOConfig("category", slug);
  const { data: products = [], isLoading } = useProducts(slug);

  // Verify the category itself exists — prevents soft-404s on bogus slugs.
  const { data: categoryRecord, isLoading: catLoading } = useQuery({
    queryKey: ["category-exists", slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name")
        .eq("slug", slug)
        .maybeSingle();
      return data;
    },
    enabled: !!slug,
  });
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    const arr = [...products];
    if (sort === "price-asc") arr.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") arr.sort((a, b) => b.price - a.price);
    return arr;
  }, [products, sort]);

  // Reset paging when filters/category change
  useEffect(() => {
    setPage(1);
  }, [slug, sort]);

  const visible = sorted.slice(0, page * PAGE_SIZE);
  const hasMore = visible.length < sorted.length;

  const loadMore = useCallback(() => setPage((p) => p + 1), []);
  const sentinelRef = useInfiniteScroll(loadMore, { hasMore, rootMargin: "600px" });

  const title = slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : "All";

  if (!catLoading && !categoryRecord) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <SEOHead
          title="Category Not Found"
          description="This category does not exist or has been removed."
          noindex
        />
        <h1 className="text-2xl uppercase tracking-[0.2em] mb-3">Category Not Found</h1>
        <p className="text-sm text-muted-foreground mb-6">
          This category is no longer available.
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
        { "@type": "ListItem", "position": 2, "name": "Shop", "item": `${BASE_URL}/shop` },
        { "@type": "ListItem", "position": 3, "name": title, "item": `${BASE_URL}/category/${slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `${title} Jerseys`,
      "url": `${BASE_URL}/category/${slug}`,
      "description": `Shop authentic ${title} jerseys at Roll The Jersey. Premium quality, fast delivery in Bangladesh.`,
      "isPartOf": { "@id": `${BASE_URL}/#website` },
      "mainEntity": {
        "@type": "ItemList",
        "numberOfItems": sorted.length,
        "itemListElement": sorted.slice(0, 20).map((p: any, i: number) => ({
          "@type": "ListItem",
          "position": i + 1,
          "url": `${BASE_URL}/product/${p.slug}`,
          "name": p.name,
        })),
      },
    },
  ];

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 animate-fade-in">
      <SEOHead
        title={seo?.title || `${title} Jerseys`}
        description={seo?.description || `Shop premium ${title} jerseys at Roll The Jersey. Authentic kits, fast delivery across Bangladesh.`}
        keywords={seo?.keywords || `${title} jersey, ${title} kit, buy ${title} jersey Bangladesh, ${title} football jersey`}
        image={seo?.ogImage || undefined}
        url={seo?.canonicalUrl || `/category/${slug}`}
        type="website"
        imageAlt={`${title} jerseys collection`}
        jsonLd={ld}
      />
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="text-muted-foreground uppercase tracking-wide mb-1 text-[clamp(0.65rem,1.2vw,0.875rem)] font-normal"
          >
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link to="/" className="hover:text-foreground transition-colors duration-300">Home</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to="/shop" className="hover:text-foreground transition-colors duration-300">Shop</Link>
              </li>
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
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <p className="text-muted-foreground text-center py-16">No products found in this category.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {visible.map((p) => (
              <ProductCard
                key={p.id}
                id={p.id}
                name={p.name}
                slug={p.slug}
                brand={p.brand}
                price={p.price}
                comparePrice={p.compare_price}
                image={p.images?.[0] ?? "/placeholder.svg"}
                images={p.images as string[]}
                stock={p.stock}
              />
            ))}
            {hasMore &&
              Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <ProductCardSkeleton key={`sk-${i}`} />
              ))}
          </div>
          {hasMore && <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />}
          {!hasMore && sorted.length > PAGE_SIZE && (
            <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground mt-10">
              End of results
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default Category;
