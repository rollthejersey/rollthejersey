import { Link, useNavigate } from "react-router-dom";
import { Heart, Eye } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import QuickView from "./QuickView";
import { prefetchRoute } from "@/lib/prefetch";

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  price: number;
  comparePrice: number | null;
  image: string;
  images?: string[];
  stock?: number;
}

const ProductCard = ({ id, name, slug, brand, price, comparePrice, image, images, stock }: ProductCardProps) => {
  const outOfStock = stock !== undefined && stock <= 0;
  const { user } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const wishlisted = user ? isInWishlist(id) : false;
  const [hovered, setHovered] = useState(false);
  const [quickView, setQuickView] = useState(false);

  const secondImage = images && images.length > 1 ? images[1] : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickView(true);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/product/${slug}`);
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: "Please sign in", description: "You need to sign in to save items." });
      return;
    }
    toggleWishlist.mutate(id, {
      onSuccess: () => toast({ title: wishlisted ? "Removed from wishlist" : "Added to wishlist!", description: wishlisted ? `${name} removed.` : `${name} saved to your wishlist.` }),
    });
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickView(true);
  };

  return (
    <>
      <div className="group relative flex flex-col h-full">
        <Link
          to={`/product/${slug}`}
          className="flex flex-col flex-1"
          onMouseEnter={() => prefetchRoute(`/product/${slug}`)}
          onTouchStart={() => prefetchRoute(`/product/${slug}`)}
        >
          {/* Image container with crossfade */}
          <div
            className="aspect-square overflow-hidden bg-secondary relative border border-border"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            {/* Primary image */}
            <img
              src={image}
              alt={name}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out ${
                hovered && secondImage ? "opacity-0" : "opacity-100"
              } ${outOfStock ? "opacity-50" : ""}`}
              loading="lazy"
            />
            {/* Second image (fade in) */}
            {secondImage && (
              <img
                src={secondImage}
                alt={`${name} alternate`}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out ${
                  hovered ? "opacity-100" : "opacity-0"
                } ${outOfStock ? "opacity-50" : ""}`}
                loading="lazy"
              />
            )}

            {outOfStock && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="bg-background/90 backdrop-blur-sm text-foreground text-xs md:text-sm font-medium px-3 py-1.5 uppercase tracking-wider">
                  Out of Stock
                </span>
              </div>
            )}

            {/* Discount badge */}
            {comparePrice && comparePrice > price && (
              <div className="absolute top-2 left-2">
                <span className="bg-foreground text-background text-[10px] md:text-xs font-medium px-2 py-0.5 uppercase tracking-wider">
                  -{Math.round(((comparePrice - price) / comparePrice) * 100)}%
                </span>
              </div>
            )}

            {/* Quick action icons - top right */}
            <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <button
                onClick={handleQuickView}
                className="p-1.5 md:p-2 bg-background/80 backdrop-blur-sm active:scale-95 transition-transform"
                aria-label="Quick view"
              >
                <Eye className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </button>
              <button
                onClick={handleToggleWishlist}
                className="p-1.5 md:p-2 bg-background/80 backdrop-blur-sm active:scale-95 transition-transform"
                aria-label="Toggle wishlist"
              >
                <Heart className={`h-3.5 w-3.5 md:h-4 md:w-4 ${wishlisted ? "fill-foreground" : ""}`} />
              </button>
            </div>
          </div>

          {/* Product info */}
          <div className="mt-3 space-y-1 flex-1 flex flex-col">
            {brand && (
              <p className="text-muted-foreground uppercase tracking-widest font-normal text-[10px] md:text-xs">
                {brand}
              </p>
            )}
            <p className="font-medium leading-snug line-clamp-2 text-xs md:text-base min-h-[2.5rem] md:min-h-[3rem]">{name}</p>
            <div className="flex items-center gap-1.5 mt-auto">
              <span className="font-semibold text-sm md:text-base">৳{price.toLocaleString()}</span>
              {comparePrice && comparePrice > price && (
                <span className="text-muted-foreground line-through font-normal text-xs md:text-sm">
                  ৳{comparePrice.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </Link>

        {/* CTA Buttons */}
        <div className="mt-2.5 flex gap-1.5 md:gap-2">
          <button
            onClick={handleAddToCart}
            disabled={outOfStock}
            className="flex-1 bg-secondary text-secondary-foreground border border-muted text-[10px] md:text-sm uppercase tracking-wider py-2 md:py-2.5 active:scale-[0.97] transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed font-thin relative overflow-hidden before:absolute before:inset-0 before:bg-background before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          >
            <span className="relative z-10">Add to Bag</span>
          </button>
          <button
            onClick={handleBuyNow}
            disabled={outOfStock}
            className="flex-1 bg-background text-foreground border border-muted text-[10px] md:text-sm uppercase tracking-wider py-2 md:py-2.5 active:scale-[0.97] transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed font-thin relative overflow-hidden before:absolute before:inset-0 before:bg-secondary before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          >
            <span className="relative z-10">Buy Now</span>
          </button>
        </div>
      </div>

      <QuickView
        open={quickView}
        onOpenChange={setQuickView}
        productId={id}
        productSlug={slug}
      />
    </>
  );
};

export default ProductCard;
