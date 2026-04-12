import ProductCard from "@/components/ProductCard";
import SectionHeader from "./SectionHeader";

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

interface ProductSectionProps {
  label?: string;
  title: string;
  products: Product[];
  viewAllLink?: string;
  columns?: 2 | 3 | 4;
}

const colClasses = {
  2: "grid-cols-2 md:grid-cols-2",
  3: "grid-cols-2 md:grid-cols-3",
  4: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
};

const ProductSection = ({ label, title, products, viewAllLink, columns = 4 }: ProductSectionProps) => {
  if (products.length === 0) return null;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <SectionHeader label={label} title={title} viewAllLink={viewAllLink} />
        <div className={`grid ${colClasses[columns]} gap-4 md:gap-6`}>
          {products.map((p) => (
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
              stock={p.stock}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductSection;
