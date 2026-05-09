import { useParams, Link, useNavigate } from "react-router-dom";
import { useProduct } from "@/hooks/useProducts";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useCallback } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import ImageMagnifier from "@/components/ImageMagnifier";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";
import { useSwipe } from "@/hooks/useSwipe";
import RelatedProducts from "@/components/RelatedProducts";
import { useProductPresence } from "@/hooks/useProductPresence";
import ProductReviews from "@/components/ProductReviews";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading } = useProduct(slug!);
  const { data: seo } = useSEOConfig("product", slug);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const { toast } = useToast();
  const viewerCount = useProductPresence(product?.id);

  const images = (product?.images as string[]) ?? [];

  // Reviews aggregate (for SEO JSON-LD). Component below renders the full UI.
  const { data: reviewStats } = useQuery({
    queryKey: ["review-stats", product?.id],
    enabled: !!product?.id,
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("public_reviews")
        .select("rating, body, title, reviewer_name, created_at")
        .eq("product_id", product!.id);
      const list = (data ?? []) as Array<{ rating: number; body: string | null; title: string | null; reviewer_name: string | null; created_at: string }>;
      const count = list.length;
      const avg = count > 0 ? list.reduce((a, r) => a + (r.rating || 0), 0) / count : 0;
      return { count, avg, list };
    },
  });

  const nextImg = useCallback(() => {
    if (images.length > 1) {
      setSelectedImage((p) => (p + 1) % images.length);
      setSelectedVariantId(null);
    }
  }, [images.length]);

  const prevImg = useCallback(() => {
    if (images.length > 1) {
      setSelectedImage((p) => (p - 1 + images.length) % images.length);
      setSelectedVariantId(null);
    }
  }, [images.length]);

  const swipeHandlers = useSwipe({
    onSwipeLeft: nextImg,
    onSwipeRight: prevImg,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="aspect-[3/4] bg-secondary animate-pulse" />
          <div className="space-y-4">
            <div className="h-6 w-32 bg-secondary animate-pulse" />
            <div className="h-10 w-64 bg-secondary animate-pulse" />
            <div className="h-6 w-24 bg-secondary animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <SEOHead
          title="Product Not Found"
          description="This product does not exist or has been removed."
          noindex
        />
        <h1 className="text-2xl uppercase tracking-[0.2em] mb-3">Product Not Found</h1>
        <p className="text-sm text-muted-foreground mb-6">
          This product is no longer available or has been moved.
        </p>
        <a href="/shop" className="text-sm uppercase tracking-widest underline">
          Browse the Shop
        </a>
      </div>
    );
  }

  const variants = product.variants ?? [];
  const selectedVariant = variants.find((v: any) => v.id === selectedVariantId);
  const displayPrice = selectedVariant?.price ?? product.price;
  const displayStock = selectedVariant ? selectedVariant.stock : product.stock;
  // If the product itself is marked out-of-stock, treat every variant as out-of-stock too.
  const isOutOfStock = (product.stock ?? 0) <= 0 || displayStock <= 0;

  const variantImageUrl = selectedVariant?.image_url;
  const displayImageSrc = variantImageUrl || images[selectedImage] || "/placeholder.svg";

  const productUrl = `${BASE_URL}/product/${product.slug}`;
  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
  const productIntro = product.description?.replace(/\s+/g, " ").trim();
  const seoTitle = seo?.title || `${product.name} | ${product.brand || product.category?.name || "Premium Jersey"}`;
  const seoDescription = seo?.description || (
    productIntro
      ? `${productIntro.slice(0, 118)}${productIntro.length > 118 ? "…" : ""} Shop online in Bangladesh with fast delivery.`
      : `Buy ${product.name} from Roll The Jersey. Premium ${product.category?.name || "sports"} jersey in Bangladesh, BDT pricing, secure checkout and fast delivery.`
  );
  const seoKeywords = seo?.keywords || [
    product.name,
    product.brand,
    product.category?.name,
    (product as any).league,
    "jersey Bangladesh",
    "buy football jersey online",
    "Roll The Jersey",
  ].filter(Boolean).join(", ");

  const productLd: Record<string, any>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
        { "@type": "ListItem", "position": 2, "name": "Shop", "item": `${BASE_URL}/shop` },
        ...(product.category
          ? [{
              "@type": "ListItem",
              "position": 3,
              "name": product.category.name,
              "item": `${BASE_URL}/category/${product.category.slug}`,
            }]
          : []),
        {
          "@type": "ListItem",
          "position": product.category ? 4 : 3,
          "name": product.name,
          "item": productUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": productUrl,
      "name": product.name,
      "description": seoDescription,
      "image": images.length > 0 ? images : [`${BASE_URL}/placeholder.svg`],
      "sku": product.id,
      "mpn": product.id,
      "category": product.category?.name,
      "url": productUrl,
      "brand": {
        "@type": "Brand",
        "name": product.brand || "Roll The Jersey",
      },
      "offers": {
        "@type": "Offer",
        "price": displayPrice,
        "priceCurrency": "BDT",
        "priceValidUntil": priceValidUntil,
        "availability": displayStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        "itemCondition": "https://schema.org/NewCondition",
        "url": productUrl,
        "seller": {
          "@type": "Organization",
          "name": "Roll The Jersey",
          "url": BASE_URL,
        },
        "hasMerchantReturnPolicy": {
          "@type": "MerchantReturnPolicy",
          "applicableCountry": "BD",
          "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
          "merchantReturnDays": 7,
          "returnMethod": "https://schema.org/ReturnByMail",
          "returnFees": "https://schema.org/FreeReturn",
        },
        "shippingDetails": {
          "@type": "OfferShippingDetails",
          "shippingRate": {
            "@type": "MonetaryAmount",
            "value": displayPrice >= 5000 ? 0 : 150,
            "currency": "BDT",
          },
          "shippingDestination": {
            "@type": "DefinedRegion",
            "addressCountry": "BD",
          },
          "deliveryTime": {
            "@type": "ShippingDeliveryTime",
            "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
            "transitTime": { "@type": "QuantitativeValue", "minValue": 1, "maxValue": 5, "unitCode": "DAY" },
          },
        },
      },
    },
  ];

  if (reviewStats && reviewStats.count > 0) {
    (productLd[1] as any).aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(reviewStats.avg.toFixed(2)),
      reviewCount: reviewStats.count,
      bestRating: 5,
      worstRating: 1,
    };
    (productLd[1] as any).review = reviewStats.list.slice(0, 20).map((r) => ({
      "@type": "Review",
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
      author: { "@type": "Person", name: r.reviewer_name || "Customer" },
      datePublished: r.created_at,
      name: r.title || undefined,
      reviewBody: r.body || undefined,
    }));
  }

  const handleVariantSelect = (variantId: string) => {
    const newId = variantId === selectedVariantId ? null : variantId;
    setSelectedVariantId(newId);
  };

  const handleAddToCart = () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to add items to your bag.", variant: "destructive" });
      return;
    }
    if (variants.length > 0 && !selectedVariantId) {
      toast({ title: "Select a variant", description: "Please choose a size/option before adding to bag.", variant: "destructive" });
      return;
    }
    addToCart.mutate({ productId: product.id, variantId: selectedVariantId ?? undefined, quantity });
    toast({ title: "Added to bag", description: `${product.name}${selectedVariant ? ` — ${selectedVariant.name}` : ""} × ${quantity}` });
  };

  const handleBuyNow = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to continue to checkout.", variant: "destructive" });
      return;
    }
    if (variants.length > 0 && !selectedVariantId) {
      toast({ title: "Select a variant", description: "Please choose a size/option before continuing.", variant: "destructive" });
      return;
    }
    try {
      await addToCart.mutateAsync({ productId: product.id, variantId: selectedVariantId ?? undefined, quantity });
      navigate("/checkout");
    } catch {
      toast({ title: "Something went wrong", description: "Please try again.", variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={seo?.ogImage || images[0]}
        imageAlt={product.name}
        url={seo?.canonicalUrl || `/product/${product.slug}`}
        type="product"
        jsonLd={productLd}
      />
      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-6 font-normal">
        <Link to="/" className="hover:text-foreground transition-colors duration-300">Home</Link>
        {product.category && (
          <> / <Link to={`/category/${product.category.slug}`} className="hover:text-foreground transition-colors duration-300">{product.category.name}</Link></>
        )}
        {" / "}{product.name}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,440px)_1fr] gap-8 lg:gap-12">
        {/* Image Gallery — swipeable on touch */}
        <div className="space-y-4">
          <div
            className="relative aspect-[3/4] bg-secondary overflow-hidden touch-pan-y"
            {...swipeHandlers}
          >
            <ImageMagnifier src={displayImageSrc} alt={product.name} />
            {images.length > 1 && (
              <>
                <button
                  onClick={prevImg}
                  aria-label="Previous image"
                  className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full border-2 border-muted bg-secondary text-secondary-foreground overflow-hidden transition-all duration-300 hover:scale-110 group/btn"
                >
                  <span className="absolute inset-0 rounded-full bg-background scale-0 group-hover/btn:scale-100 transition-transform duration-500 ease-out" />
                  <ChevronLeft className="h-5 w-5 relative z-10 transition-transform duration-300 group-hover/btn:-translate-x-0.5 group-hover/btn:text-foreground" />
                </button>
                <button
                  onClick={nextImg}
                  aria-label="Next image"
                  className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full border-2 border-muted bg-secondary text-secondary-foreground overflow-hidden transition-all duration-300 hover:scale-110 group/btn"
                >
                  <span className="absolute inset-0 rounded-full bg-background scale-0 group-hover/btn:scale-100 transition-transform duration-500 ease-out" />
                  <ChevronRight className="h-5 w-5 relative z-10 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:text-foreground" />
                </button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <>
              {/* Dot indicators on mobile */}
              <div className="flex justify-center gap-1.5 md:hidden">
                {images.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => { setSelectedImage(i); setSelectedVariantId(null); }}
                    className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
                      i === selectedImage && !variantImageUrl ? "w-5 bg-foreground" : "w-1.5 bg-foreground/30"
                    }`}
                  />
                ))}
              </div>
              {/* Thumbnail strip on desktop */}
              <div className="hidden md:flex gap-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => { setSelectedImage(i); setSelectedVariantId(null); }}
                    className={`w-16 h-16 border-2 overflow-hidden transition-all duration-300 ${i === selectedImage && !variantImageUrl ? "border-foreground" : "border-transparent"}`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Info Panel */}
        <div className="space-y-6">
          {product.brand && (
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-normal">{product.brand}</p>
          )}
          <h1 className="text-2xl md:text-3xl">{product.name}</h1>
          <div className="flex items-center gap-3">
            {displayStock <= 0 ? (
              <span className="text-xl font-medium">N/A</span>
            ) : (
              <>
                <span className="text-xl font-medium">৳{displayPrice.toLocaleString()}</span>
                {product.compare_price && product.compare_price > displayPrice && (
                  <span className="text-lg text-muted-foreground line-through font-normal">
                    ৳{product.compare_price.toLocaleString()}
                  </span>
                )}
              </>
            )}
          </div>

          {viewerCount > 0 && (
            <div
              key={viewerCount}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tracking-wide font-normal animate-fade-in"
              aria-live="polite"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                {viewerCount === 1
                  ? "1 customer is viewing this product"
                  : `${viewerCount} customers are viewing this product`}
              </span>
            </div>
          )}

          {/* Variant Selection */}
          {variants.length > 0 && (
            <div className="space-y-3">
              <span className="text-sm uppercase tracking-wide font-normal">Size / Variant</span>
              <div className="flex flex-wrap gap-2">
                {variants.map((v: any) => (
                  <button
                    key={v.id}
                    onClick={() => handleVariantSelect(v.id)}
                    disabled={v.stock <= 0}
                    className={`px-4 py-2 border text-sm transition-all duration-300 relative overflow-hidden ${
                      v.id === selectedVariantId
                        ? "border-muted bg-secondary text-secondary-foreground"
                        : v.stock <= 0
                        ? "border-muted text-muted-foreground opacity-50 cursor-not-allowed line-through"
                        : "border-muted bg-background before:absolute before:inset-0 before:bg-secondary before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                    }`}
                  >
                    <span className="relative z-10">{v.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="flex items-center gap-4 font-normal">
            <span className="text-sm uppercase tracking-wide">Quantity</span>
            <div className="flex items-center border border-muted">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-2 transition-colors duration-200 hover:bg-secondary">
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-4 py-2 text-sm min-w-[40px] text-center">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="px-3 py-2 transition-colors duration-200 hover:bg-secondary">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <Button onClick={handleAddToCart} className="w-full bg-secondary text-secondary-foreground border border-muted before:bg-background" size="lg" arrow disabled={displayStock <= 0}>
            {displayStock <= 0 ? "Out of Stock" : "Add to Bag"}
          </Button>

          <Button onClick={handleBuyNow} variant="outline" className="w-full" size="lg" arrow disabled={displayStock <= 0}>
            {displayStock <= 0 ? "Out of Stock" : "Buy Now"}
          </Button>

          {displayStock > 0 && displayStock <= 5 && (
            <p className="text-destructive text-sm">Only {displayStock} left in stock!</p>
          )}

          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="description">
              <AccordionTrigger className="text-sm uppercase tracking-wide">Description</AccordionTrigger>
              <AccordionContent className="text-sm font-light text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {product.description || "No description available."}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger className="text-sm uppercase tracking-wide">Shipping & Returns</AccordionTrigger>
              <AccordionContent className="text-sm font-light text-muted-foreground leading-relaxed">
                Free shipping on orders over ৳5,000 within Bangladesh. Standard delivery within 3-5 business days.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <RelatedProducts
        categoryId={product.category_id ?? null}
        excludeId={product.id}
        categoryName={product.category?.name}
      />

      <ProductReviews productId={product.id} productName={product.name} />
    </div>
  );
};

export default ProductDetail;
