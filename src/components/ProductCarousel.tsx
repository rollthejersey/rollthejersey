import { useRef, useEffect, useState, useCallback } from "react";
import ProductCard from "./ProductCard";

interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  price: number;
  compare_price: number | null;
  images: string[];
}

const ProductCarousel = ({ title, products }: { title: string; products: Product[] }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollX, setScrollX] = useState(0);
  const [maxScroll, setMaxScroll] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  const updateMax = useCallback(() => {
    const track = trackRef.current;
    if (track) {
      setMaxScroll(Math.max(0, track.scrollWidth - track.clientWidth));
    }
  }, []);

  useEffect(() => {
    updateMax();
    window.addEventListener("resize", updateMax);
    return () => window.removeEventListener("resize", updateMax);
  }, [updateMax, products]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || maxScroll <= 0) return;

    const handleWheel = (e: WheelEvent) => {
      const rect = section.getBoundingClientRect();
      const sectionTop = rect.top;
      const sectionBottom = rect.bottom;
      const viewH = window.innerHeight;

      // Section is in view when its top is at or above the viewport top area
      const inView = sectionTop <= 80 && sectionBottom >= viewH * 0.5;

      if (!inView) {
        if (isLocked) setIsLocked(false);
        return;
      }

      const delta = e.deltaY;

      // Scrolling down and haven't reached end
      if (delta > 0 && scrollX < maxScroll) {
        e.preventDefault();
        setIsLocked(true);
        setScrollX((prev) => Math.min(prev + Math.abs(delta) * 2, maxScroll));
        return;
      }

      // Scrolling up and haven't reached start
      if (delta < 0 && scrollX > 0) {
        e.preventDefault();
        setIsLocked(true);
        setScrollX((prev) => Math.max(prev - Math.abs(delta) * 2, 0));
        return;
      }

      // At boundaries, release lock
      if (isLocked) setIsLocked(false);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [scrollX, maxScroll, isLocked]);

  // Apply the horizontal scroll position
  useEffect(() => {
    const track = trackRef.current;
    if (track) {
      track.scrollLeft = scrollX;
    }
  }, [scrollX]);

  return (
    <section ref={sectionRef} className="py-16">
      <div className="container mx-auto px-4">
        <h2 className="mb-8">{title}</h2>
        <div
          ref={trackRef}
          className="flex gap-4 md:gap-6 pb-4 overflow-x-auto scrollbar-hide"
          style={{ scrollBehavior: "auto", overflowX: "hidden" }}
        >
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
        {/* Progress indicator */}
        {maxScroll > 0 && (
          <div className="mt-4 h-[2px] bg-border relative">
            <div
              className="absolute top-0 left-0 h-full bg-foreground transition-all duration-150 ease-out"
              style={{ width: `${(scrollX / maxScroll) * 100}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductCarousel;
