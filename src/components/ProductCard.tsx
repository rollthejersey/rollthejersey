import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuth } from "@/contexts/AuthContext";

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  price: number;
  comparePrice: number | null;
  image: string;
}

const ProductCard = ({ id, name, slug, brand, price, comparePrice, image }: ProductCardProps) => {
  const { user } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const wishlisted = user ? isInWishlist(id) : false;

  return (
    <div className="group relative">
      <Link to={`/product/${slug}`}>
        <div className="aspect-square overflow-hidden bg-secondary">
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-105"
            loading="lazy"
          />
        </div>
        <div className="mt-3 space-y-1">
          {brand && <p className="text-muted-foreground uppercase tracking-wide font-normal text-sm">{brand}</p>}
          <p className="font-medium leading-snug text-base">{name}</p>
          <div className="flex items-center gap-2">
            <span className="font-medium text-base">৳{price.toLocaleString()}</span>
            {comparePrice && comparePrice > price && (
              <span className="text-muted-foreground line-through text-base font-normal">
                ৳{comparePrice.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </Link>
      {user && (
        <button
          onClick={(e) => { e.preventDefault(); toggleWishlist.mutate(id); }}
          className="absolute top-3 right-3 p-2 bg-background/80 backdrop-blur-sm transition-opacity duration-200 opacity-0 group-hover:opacity-100"
          aria-label="Toggle wishlist"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? "fill-foreground" : ""}`} />
        </button>
      )}
    </div>
  );
};

export default ProductCard;
