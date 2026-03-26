import ProductCard from "./ProductCard";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  price: number;
  compare_price: number | null;
  images: string[];
}

const ProductCarousel = ({ title, products }: { title: string; products: Product[] }) => (
  <section className="py-16">
    <div className="container mx-auto px-4">
      <h2 className="mb-8">{title}</h2>
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-4 md:gap-6 pb-4">
          {products.map((p) => (
            <div key={p.id} className="w-[200px] md:w-[260px] flex-shrink-0">
              <ProductCard
                id={p.id}
                name={p.name}
                slug={p.slug}
                brand={p.brand}
                price={p.price}
                comparePrice={p.compare_price}
                image={p.images?.[0] ?? "/placeholder.svg"}
              />
            </div>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  </section>
);

export default ProductCarousel;
