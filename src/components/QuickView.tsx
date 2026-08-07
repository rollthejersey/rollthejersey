import LazyImage from "@/components/LazyImage";
import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Minus, Plus, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useSwipe } from "@/hooks/useSwipe";

interface QuickViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  productSlug: string;
}

const QuickView = ({ open, onOpenChange, productId, productSlug }: QuickViewProps) => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);

  const { data: product } = useQuery({
    queryKey: ["product-quick", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, variants:product_variants(*)")
        .eq("id", productId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const images = (product?.images as string[]) ?? [];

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

  if (!product) return null;

  const variants = product.variants ?? [];
  const selectedVariant = variants.find((v: any) => v.id === selectedVariantId);
  const displayPrice = selectedVariant?.price ?? product.price;
  const displayStock = selectedVariant ? selectedVariant.stock : product.stock;
  const variantImage = selectedVariant?.image_url;
  const displayImageSrc = variantImage || images[selectedImage] || "/placeholder.svg";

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
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 gap-0 overflow-hidden rounded-none border-border
          max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:translate-x-0 max-md:translate-y-0
          max-md:w-full max-md:max-w-full max-md:h-[55vh]
          md:max-w-3xl
          data-[state=open]:duration-300 data-[state=closed]:duration-200"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 h-full">
          {/* Image gallery — swipeable on touch, arrows only on desktop */}
          <div
            className="relative bg-secondary md:aspect-[3/4] max-md:h-[55%] touch-pan-y shrink-0"
            {...swipeHandlers}
          >
            <img
              src={displayImageSrc}
              alt={product.name}
              className="w-full h-full object-cover transition-opacity duration-500 ease-out"
            />
            {images.length > 1 && (
              <>
                {/* Arrow buttons — hidden on touch/mobile, visible on desktop */}
                <button
                  onClick={prevImg}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-background/80 backdrop-blur-sm hover:bg-background transition-all duration-300 hidden md:block"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={nextImg}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-background/80 backdrop-blur-sm hover:bg-background transition-all duration-300 hidden md:block"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(i)}
                      className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
                        i === selectedImage ? "w-5 bg-foreground" : "w-1.5 bg-foreground/30"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Product info */}
          <div className="p-3 md:p-6 flex flex-col justify-between max-md:flex-1 max-md:min-h-0 md:max-h-[80vh] overflow-y-auto">
            <div className="space-y-2.5 md:space-y-4">
              {product.brand && (
                <p className="text-[10px] md:text-xs text-muted-foreground uppercase tracking-widest font-normal">{product.brand}</p>
              )}
              <h2 className="text-sm md:text-2xl font-medium leading-snug line-clamp-2">{product.name}</h2>

              <div className="flex items-center gap-2">
                <span className="text-sm md:text-xl font-medium">৳{displayPrice.toLocaleString()}</span>
                {product.compare_price && product.compare_price > displayPrice && (
                  <span className="text-muted-foreground line-through text-xs md:text-base">
                    ৳{product.compare_price.toLocaleString()}
                  </span>
                )}
              </div>

              {product.description && (
                <div className="hidden md:block">
                  <p className={`text-muted-foreground text-xs md:text-sm leading-relaxed font-normal ${descExpanded ? "" : "line-clamp-5"}`}>
                    {product.description}
                  </p>
                  <button
                    onClick={() => setDescExpanded((v) => !v)}
                    className="mt-1 text-[11px] md:text-xs uppercase tracking-widest font-normal underline underline-offset-2 hover:opacity-70 transition-opacity"
                  >
                    {descExpanded ? "See less" : "See more"}
                  </button>
                </div>
              )}

              {/* Variants */}
              {variants.length > 0 && (
                <div className="space-y-1.5 md:space-y-2">
                  <span className="text-[10px] md:text-xs uppercase tracking-wide font-normal">Size / Variant</span>
                  <div className="flex flex-wrap gap-1.5">
                    {variants.map((v: any) => (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVariantId(v.id === selectedVariantId ? null : v.id)}
                        disabled={v.stock <= 0}
                        className={`px-2.5 py-1 md:px-3 md:py-1.5 border text-[11px] md:text-xs transition-all duration-300 ease-out ${
                          v.id === selectedVariantId
                            ? "border-foreground bg-foreground text-background"
                            : v.stock <= 0
                            ? "border-border text-muted-foreground opacity-50 cursor-not-allowed line-through"
                            : "border-border hover:border-foreground"
                        }`}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] md:text-xs uppercase tracking-wide font-normal">Qty</span>
                <div className="flex items-center border border-border">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-2 py-1 md:px-2.5 md:py-1.5 transition-colors duration-200 hover:bg-secondary">
                    <Minus className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  </button>
                  <span className="px-2.5 py-1 md:px-3 md:py-1.5 text-xs md:text-sm min-w-[28px] text-center">{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className="px-2 py-1 md:px-2.5 md:py-1.5 transition-colors duration-200 hover:bg-secondary">
                    <Plus className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  </button>
                </div>
              </div>

              {displayStock > 0 && displayStock <= 5 && (
                <p className="text-[10px] md:text-xs text-destructive">Only {displayStock} left in stock</p>
              )}
            </div>

            <div className="space-y-2 mt-3 md:mt-5">
              <Button onClick={handleAddToCart} className="w-full h-9 md:h-10 text-xs md:text-sm" arrow disabled={displayStock <= 0}>
                {displayStock <= 0 ? "Out of Stock" : "Add to Bag"}
              </Button>
              <Link to={`/product/${productSlug}`} onClick={() => onOpenChange(false)}>
                <Button variant="outline" className="w-full gap-2 h-8 md:h-10 text-[11px] md:text-sm">
                  View Full Details
                  <ExternalLink className="h-3 w-3 md:h-3.5 md:w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuickView;
