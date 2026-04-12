import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Eye } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import QuickView from "./QuickView";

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
  const wishlisted = user ? isInWishlist(id) : false;
  const [hovered, setHovered] = useState(false);
  const [quickView, setQuickView] = useState(false);

  const secondImage = images && images.length > 1 ? images[1] : null;
  const displayImage = hovered && secondImage ? secondImage : image;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Please sign in", description: "You need to sign in to add items to your bag." });
      return;
    }
    addToCart.mutate({ productId: id }, {
      onSuccess: () => toast({ title: "Added to bag!", description: `${name} has been added to your bag.` }),
    });
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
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
    setQuickView(true);
  };

  return (
    <>
      <div className="group relative">
        <Link to={`/product/${slug}`}>
          <div
            className="aspect-square overflow-hidden bg-secondary relative"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            <img
              src={displayImage}
              alt={name}
              className={`w-full h-full object-cover transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-105 ${outOfStock ? "opacity-50" : ""}`}
              loading="lazy"
            />
            {outOfStock && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="bg-background/90 backdrop-blur-sm text-foreground text-xs md:text-sm font-medium px-3 py-1.5 uppercase tracking-wider">
                  Out of Stock
                </span>
              </div>
            )}
          </div>
          <div className="mt-2 md:mt-3 space-y-0.5 md:space-y-1">
            {brand && <p className="text-muted-foreground uppercase tracking-wide font-normal text-[clamp(0.6rem,1.1vw,0.85rem)]">{brand}</p>}
            <p className="font-medium leading-snug line-clamp-2 text-[clamp(0.7rem,1.3vw,1rem)]">{name}</p>
            <div className="flex items-center gap-1 md:gap-2">
              <span className="font-medium text-[clamp(0.7rem,1.3vw,1rem)]">৳{price.toLocaleString()}</span>
              {comparePrice && comparePrice > price && (
                <span className="text-muted-foreground line-through font-normal text-[clamp(0.7rem,1.3vw,1rem)]">
                  ৳{comparePrice.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </Link>
        <div className="absolute top-2 right-2 md:top-3 md:right-3 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={handleQuickView}
            className="p-1.5 md:p-2 bg-background/80 backdrop-blur-sm"
            aria-label="Quick view"
          >
            <Eye className="h-3.5 w-3.5 md:h-4 md:w-4" />
          </button>
          <button
            onClick={handleToggleWishlist}
            className="p-1.5 md:p-2 bg-background/80 backdrop-blur-sm"
            aria-label="Toggle wishlist"
          >
            <Heart className={`h-3.5 w-3.5 md:h-4 md:w-4 ${wishlisted ? "fill-foreground" : ""}`} />
          </button>
          <button
            onClick={handleAddToCart}
            className="p-1.5 md:p-2 bg-background/80 backdrop-blur-sm"
            aria-label="Add to bag"
          >
            <ShoppingBag className="h-3.5 w-3.5 md:h-4 md:w-4" />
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
