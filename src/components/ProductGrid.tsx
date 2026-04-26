import ProductCard from "./ProductCard";

interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  price: number;
  compare_price: number | null;
  images: string[];
  stock?: number;
}

const ProductGrid = ({ products }: { products: Product[] }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
    {products.map((p, idx) => (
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
        // First row (up to 4 cards) is most likely above the fold — load eagerly.
        priority={idx < 4}
      />
    ))}
  </div>
);

export default ProductGrid;
