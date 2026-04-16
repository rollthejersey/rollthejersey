import { useRef, useState, useEffect, useCallback } from "react";
import ProductCard from "@/components/ProductCard";
import SectionHeader from "./SectionHeader";
import { ChevronLeft, ChevronRight } from "lucide-react";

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

const ProductSection = ({ label, title, products, viewAllLink }: ProductSectionProps) => {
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
        <SectionHeader label={label} title={title} viewAllLink={viewAllLink} />
        <div className="relative group">
          {/* Desktop arrows — circular with secondary color reveal animation */}
          <button
            onClick={() => scrollBy(-1)}
            aria-label="Previous"
            disabled={!canPrev}
            className={`hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 items-center justify-center w-11 h-11 rounded-full border-2 border-muted overflow-hidden transition-all duration-300 group/btn ${
              canPrev
                ? "bg-secondary text-secondary-foreground hover:scale-110 shadow-md"
                : "bg-background text-foreground cursor-not-allowed opacity-70"
            }`}
          >
            <span
              className={`absolute inset-0 rounded-full bg-secondary scale-0 group-hover/btn:scale-100 transition-transform duration-500 ease-out ${
                canPrev ? "" : "hidden"
              }`}
            />
            <ChevronLeft className="h-5 w-5 relative z-10 transition-transform duration-300 group-hover/btn:-translate-x-0.5" />
          </button>
          <button
            onClick={() => scrollBy(1)}
            aria-label="Next"
            disabled={!canNext}
            className={`hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 items-center justify-center w-11 h-11 rounded-full border-2 border-muted overflow-hidden transition-all duration-300 group/btn ${
              canNext
                ? "bg-secondary text-secondary-foreground hover:scale-110 shadow-md"
                : "bg-background text-foreground cursor-not-allowed opacity-70"
            }`}
          >
            <span
              className={`absolute inset-0 rounded-full bg-secondary scale-0 group-hover/btn:scale-100 transition-transform duration-500 ease-out ${
                canNext ? "" : "hidden"
              }`}
            />
            <ChevronRight className="h-5 w-5 relative z-10 transition-transform duration-300 group-hover/btn:translate-x-0.5" />
          </button>

          <div
            ref={trackRef}
            className="flex gap-4 md:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory"
            style={{ scrollBehavior: "smooth" }}
          >
            {products.map((p) => (
              <div
                key={p.id}
                className="flex-shrink-0 snap-start w-[60%] sm:w-[40%] md:w-[30%] lg:w-[24%]"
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
