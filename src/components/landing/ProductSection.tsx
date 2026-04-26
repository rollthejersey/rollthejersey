import { useRef, useState, useEffect, useCallback } from "react";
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
  labelAnimation?: "none" | "glitch" | "typewriter" | "fire" | "box-outline" | "pulse-glow" | "shimmer";
  /** Animation duration in seconds. */
  animationSpeed?: number;
}

const ProductSection = ({ label, title, products, viewAllLink, labelAnimation, animationSpeed }: ProductSectionProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update, products]);

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <SectionHeader
          label={label}
          title={title}
          viewAllLink={viewAllLink}
          showArrows
          canPrev={canPrev}
          canNext={canNext}
          onPrev={() => scrollBy(-1)}
          onNext={() => scrollBy(1)}
          labelAnimation={labelAnimation}
          animationSpeed={animationSpeed}
        />
        <div className="relative group">
          <div
            ref={trackRef}
            className="flex gap-4 md:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory"
            style={{ scrollBehavior: "smooth" }}
          >
            {products.map((p, idx) => (
              <div
                key={p.id}
                className="flex-shrink-0 snap-start w-[46%] sm:w-[40%] md:w-[30%] lg:w-[24%]"
              >
                <ProductCard
                  id={p.id}
                  name={p.name}
                  slug={p.slug}
                  brand={p.brand}
                  price={p.price}
                  comparePrice={p.compare_price}
                  image={(p.images?.[0] as string) ?? "/placeholder.svg"}
                  images={p.images as string[]}
                  stock={p.stock}
                  priority={idx < 4}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductSection;
