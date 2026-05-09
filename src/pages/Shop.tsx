import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProducts, useCategories } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";
import ProductCardSkeleton from "@/components/ProductCardSkeleton";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

/* ─── hooks ─── */
const useFilters = () =>
  useQuery({
    queryKey: ["product-filters-active"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("product_filters")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      return (data ?? []) as {
        id: string;
        name: string;
        type: string;
        options: string[];
        sort_order: number;
      }[];
    },
  });

const useBrands = () =>
  useQuery({
    queryKey: ["brands-list"],
    queryFn: async () => {
      const { data } = await supabase.from("brands").select("name").order("name");
      return (data ?? []).map((b: any) => b.name as string);
    },
  });

/* ─── constants ─── */
const ITEMS_PER_PAGE = 24;
const SKELETON_COUNT = 8;

/* ─── component ─── */
const Shop = () => {
  const [searchParams] = useSearchParams();
  const teamFilter = searchParams.get("team");
  const { data: seo } = useSEOConfig("shop");

  const { data: allProducts = [], isLoading } = useProducts();
  const { data: categories = [] } = useCategories();
  const { data: adminFilters = [] } = useFilters();
  const { data: brandNames = [] } = useBrands();

  // State
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCustom, setSelectedCustom] = useState<Record<string, string[]>>({});
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    brand: true,
    category: true,
    price: true,
  });

  // Price bounds
  const priceBounds = useMemo(() => {
    if (allProducts.length === 0) return [0, 50000] as [number, number];
    const prices = allProducts.map((p) => p.price);
    return [Math.floor(Math.min(...prices)), Math.ceil(Math.max(...prices))] as [number, number];
  }, [allProducts]);

  useEffect(() => {
    setPriceRange(priceBounds);
  }, [priceBounds]);

  // Unique brands from products (fallback when admin brands table is empty)
  const productBrands = useMemo(() => {
    const s = new Set<string>();
    allProducts.forEach((p) => p.brand && s.add(p.brand));
    return Array.from(s).sort();
  }, [allProducts]);

  const brands = brandNames.length > 0 ? brandNames : productBrands;

  // Filter + search + sort
  const filtered = useMemo(() => {
    let arr = [...allProducts];

    // Team filter from URL
    if (teamFilter) {
      arr = arr.filter((p: any) => p.team_id === teamFilter);
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      arr = arr.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          ((p as any).category?.name && (p as any).category.name.toLowerCase().includes(q))
      );
    }

    // Brand
    if (selectedBrands.length > 0) {
      arr = arr.filter((p) => p.brand && selectedBrands.includes(p.brand));
    }

    // Category
    if (selectedCategories.length > 0) {
      arr = arr.filter((p) => {
        const cat = (p as any).category;
        return cat && selectedCategories.includes(cat.slug);
      });
    }

    // Price
    arr = arr.filter((p) => p.price >= priceRange[0] && p.price <= priceRange[1]);

    // Sort
    if (sort === "price-asc") arr.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") arr.sort((a, b) => b.price - a.price);
    else if (sort === "name-asc") arr.sort((a, b) => a.name.localeCompare(b.name));
    else arr.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return arr;
  }, [allProducts, search, selectedBrands, selectedCategories, priceRange, sort, selectedCustom, teamFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const visible = filtered.slice(0, page * ITEMS_PER_PAGE);
  const hasMore = visible.length < filtered.length;

  const loadMore = useCallback(() => {
    setPage((p) => p + 1);
  }, []);

  const sentinelRef = useInfiniteScroll(loadMore, { hasMore, rootMargin: "600px" });

  // Reset page on filter change
  useEffect(() => {
    setPage(1);
  }, [search, selectedBrands, selectedCategories, priceRange, sort, selectedCustom]);

  const toggleSection = (key: string) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleBrand = (brand: string) =>
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );

  const toggleCategory = (slug: string) =>
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );

  const clearAllFilters = () => {
    setSearch("");
    setSelectedBrands([]);
    setSelectedCategories([]);
    setSelectedCustom({});
    setPriceRange(priceBounds);
    setSort("newest");
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    selectedBrands.length > 0 ||
    selectedCategories.length > 0 ||
    priceRange[0] !== priceBounds[0] ||
    priceRange[1] !== priceBounds[1];

  /* ─── filter sidebar content ─── */
  const filterContent = (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          aria-label="Search products"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2"
            aria-label="Clear search"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Price Range */}
      <FilterSection
        title="Price Range"
        sectionKey="price"
        expanded={expandedSections.price}
        onToggle={() => toggleSection("price")}
      >
        <div className="px-1 pt-2 pb-1">
          <Slider
            value={priceRange}
            min={priceBounds[0]}
            max={priceBounds[1]}
            step={100}
            onValueChange={(v) => setPriceRange(v as [number, number])}
            aria-label="Price range"
          />
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>৳{priceRange[0].toLocaleString()}</span>
            <span>৳{priceRange[1].toLocaleString()}</span>
          </div>
        </div>
      </FilterSection>

      {/* Brands */}
      {brands.length > 0 && (
        <FilterSection
          title="Brand"
          sectionKey="brand"
          expanded={expandedSections.brand}
          onToggle={() => toggleSection("brand")}
        >
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {brands.map((b) => (
              <label key={b} className="flex items-center gap-2 cursor-pointer text-sm">
                <Checkbox
                  checked={selectedBrands.includes(b)}
                  onCheckedChange={() => toggleBrand(b)}
                  aria-label={`Filter by brand ${b}`}
                />
                <span className="font-normal">{b}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <FilterSection
          title="Category"
          sectionKey="category"
          expanded={expandedSections.category}
          onToggle={() => toggleSection("category")}
        >
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-2 cursor-pointer text-sm">
                <Checkbox
                  checked={selectedCategories.includes(c.slug)}
                  onCheckedChange={() => toggleCategory(c.slug)}
                  aria-label={`Filter by category ${c.name}`}
                />
                <span className="font-normal">{c.name}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      )}

      {/* Admin-defined filters */}
      {adminFilters.map((f) => (
        <FilterSection
          key={f.id}
          title={f.name}
          sectionKey={f.id}
          expanded={expandedSections[f.id] ?? true}
          onToggle={() => toggleSection(f.id)}
        >
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {(f.options ?? []).map((opt) => (
              <label key={opt} className="flex items-center gap-2 cursor-pointer text-sm">
                <Checkbox
                  checked={(selectedCustom[f.name] ?? []).includes(opt)}
                  onCheckedChange={() => {
                    setSelectedCustom((prev) => {
                      const cur = prev[f.name] ?? [];
                      return {
                        ...prev,
                        [f.name]: cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt],
                      };
                    });
                  }}
                  aria-label={`Filter by ${f.name} ${opt}`}
                />
                <span className="font-normal">{opt}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      ))}

      {/* Clear all */}
      {hasActiveFilters && (
        <Button variant="outline" size="sm" onClick={clearAllFilters} className="w-full">
          Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      <SEOHead
        title={seo?.title || "Shop All Jerseys"}
        description={seo?.description || "Shop premium football, cricket, basketball & retro jerseys. Authentic kits, fast delivery across Bangladesh — Roll The Jersey."}
        keywords={seo?.keywords || "jersey shop, football jersey Bangladesh, cricket jersey, basketball jersey, retro jersey, buy jersey online"}
        image={seo?.ogImage || undefined}
        url={seo?.canonicalUrl || "/shop"}
        imageAlt="Shop all premium sports jerseys"
        noindex={!!teamFilter}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
              { "@type": "ListItem", "position": 2, "name": "Shop", "item": `${BASE_URL}/shop` },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "Shop All Jerseys",
            "url": `${BASE_URL}/shop`,
            "description": "Premium football, cricket, basketball & retro jerseys.",
            "isPartOf": { "@id": `${BASE_URL}/#website` },
          },
        ]}
      />
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="text-muted-foreground uppercase tracking-widest mb-1 text-xs font-normal"
          >
            <ol className="flex flex-wrap items-center gap-1">
              <li><Link to="/" className="hover:text-foreground transition-colors duration-300">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-foreground">Shop</li>
            </ol>
          </nav>
          <h1>Shop All</h1>
        </div>
        <div className="flex items-center gap-3">
          {/* Mobile filter toggle */}
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            aria-label="Toggle filters"
          >
            <SlidersHorizontal className="h-4 w-4 mr-2" />
            Filters
          </Button>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[160px]" aria-label="Sort products">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="price-asc">Price: Low → High</SelectItem>
              <SelectItem value="price-desc">Price: High → Low</SelectItem>
              <SelectItem value="name-asc">Name: A → Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-64 flex-shrink-0" aria-label="Product filters">
          {filterContent}
        </aside>

        {/* Mobile filter drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-foreground/30 backdrop-blur-sm"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-background p-6 overflow-y-auto animate-fade-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-medium">Filters</h2>
                <button onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterContent}
            </div>
          </div>
        )}

        {/* Product grid */}
        <div className="flex-1 min-w-0">
          {/* Results count + active filters */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {filtered.length} product{filtered.length !== 1 ? "s" : ""}
            </p>
            {hasActiveFilters && (
              <div className="hidden lg:flex items-center gap-2 flex-wrap">
                {selectedBrands.map((b) => (
                  <FilterTag key={b} label={b} onRemove={() => toggleBrand(b)} />
                ))}
                {selectedCategories.map((s) => {
                  const cat = categories.find((c) => c.slug === s);
                  return (
                    <FilterTag
                      key={s}
                      label={cat?.name ?? s}
                      onRemove={() => toggleCategory(s)}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-secondary animate-pulse" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted-foreground mb-4">No products match your filters.</p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearAllFilters}>
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                {visible.map((p) => (
                  <ProductCard
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    slug={p.slug}
                    brand={p.brand}
                    price={p.price}
                    comparePrice={p.compare_price}
                    image={(p.images?.[0] as string) ?? "/placeholder.svg"}
                    images={p.images as string[]}
                  />
                ))}
                {hasMore &&
                  Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                    <ProductCardSkeleton key={`sk-${i}`} />
                  ))}
              </div>

              {/* Infinite scroll sentinel */}
              {hasMore && <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />}
              {!hasMore && filtered.length > ITEMS_PER_PAGE && (
                <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground mt-10">
                  End of results
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─── sub-components ─── */

const FilterSection = ({
  title,
  sectionKey,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  sectionKey: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) => (
  <div>
    <button
      onClick={onToggle}
      className="flex items-center justify-between w-full text-sm font-medium uppercase tracking-widest mb-3"
      aria-expanded={expanded}
      aria-controls={`filter-${sectionKey}`}
    >
      {title}
      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
    </button>
    {expanded && <div id={`filter-${sectionKey}`}>{children}</div>}
  </div>
);

const FilterTag = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
  <span className="inline-flex items-center gap-1 px-2 py-1 bg-secondary text-xs">
    {label}
    <button onClick={onRemove} aria-label={`Remove ${label} filter`}>
      <X className="h-3 w-3" />
    </button>
  </span>
);

export default Shop;
