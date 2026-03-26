import { useWishlist } from "@/hooks/useWishlist";
import ProductGrid from "@/components/ProductGrid";
import AccountLayout from "./AccountLayout";

const Wishlist = () => {
  const { wishlistItems } = useWishlist();

  const products = wishlistItems
    .filter((i) => i.product)
    .map((i: any) => ({
      id: i.product.id,
      name: i.product.name,
      slug: i.product.slug,
      brand: i.product.brand,
      price: i.product.price,
      compare_price: i.product.compare_price,
      images: i.product.images ?? [],
    }));

  return (
    <AccountLayout>
      <h2 className="mb-6">Wishlist</h2>
      {products.length === 0 ? (
        <p className="text-muted-foreground font-normal">Your wishlist is empty.</p>
      ) : (
        <ProductGrid products={products} />
      )}
    </AccountLayout>
  );
};

export default Wishlist;
