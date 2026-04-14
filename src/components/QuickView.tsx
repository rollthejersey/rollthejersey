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
      <DialogContent className="max-w-3xl p-0 gap-0 overflow-hidden rounded-none border-border">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Image gallery — swipeable on touch, arrows only on desktop */}
          <div
            className="relative bg-secondary aspect-square touch-pan-y"
            {...swipeHandlers}
          >
            <img
              src={displayImageSrc}
              alt={product.name}
              className="w-full h-full object-cover transition-opacity duration-300"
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
          <div className="p-5 md:p-6 flex flex-col justify-between max-h-[80vh] overflow-y-auto">
            <div className="space-y-4">
              {product.brand && (
                <p className="text-[clamp(0.6rem,1vw,0.75rem)] text-muted-foreground uppercase tracking-widest font-normal">{product.brand}</p>
              )}
              <h2 className="text-[clamp(1rem,2vw,1.5rem)] font-medium leading-snug">{product.name}</h2>

              <div className="flex items-center gap-2">
                <span className="text-[clamp(0.9rem,1.5vw,1.25rem)] font-medium">৳{displayPrice.toLocaleString()}</span>
                {product.compare_price && product.compare_price > displayPrice && (
                  <span className="text-muted-foreground line-through text-[clamp(0.8rem,1.3vw,1rem)]">
                    ৳{product.compare_price.toLocaleString()}
                  </span>
                )}
              </div>

              {product.description && (
                <p className="text-muted-foreground text-[clamp(0.7rem,1.1vw,0.875rem)] leading-relaxed line-clamp-3 font-normal">
                  {product.description}
                </p>
              )}

              {/* Variants */}
              {variants.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[clamp(0.65rem,1vw,0.8rem)] uppercase tracking-wide font-normal">Size / Variant</span>
                  <div className="flex flex-wrap gap-1.5">
                    {variants.map((v: any) => (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVariantId(v.id === selectedVariantId ? null : v.id)}
                        disabled={v.stock <= 0}
                        className={`px-3 py-1.5 border text-[clamp(0.65rem,1vw,0.8rem)] transition-all duration-300 ${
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
                <span className="text-[clamp(0.65rem,1vw,0.8rem)] uppercase tracking-wide font-normal">Qty</span>
                <div className="flex items-center border border-border">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-2.5 py-1.5 transition-colors duration-200 hover:bg-secondary">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-3 py-1.5 text-sm min-w-[32px] text-center">{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className="px-2.5 py-1.5 transition-colors duration-200 hover:bg-secondary">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {displayStock > 0 && displayStock <= 5 && (
                <p className="text-[clamp(0.6rem,1vw,0.75rem)] text-destructive">Only {displayStock} left in stock</p>
              )}
            </div>

            <div className="space-y-2.5 mt-5">
              <Button onClick={handleAddToCart} className="w-full" arrow disabled={displayStock <= 0}>
                {displayStock <= 0 ? "Out of Stock" : "Add to Bag"}
              </Button>
              <Link to={`/product/${productSlug}`} onClick={() => onOpenChange(false)}>
                <Button variant="outline" className="w-full gap-2">
                  View Full Details
                  <ExternalLink className="h-3.5 w-3.5" />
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
