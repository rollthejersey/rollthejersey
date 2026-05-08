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
  const [maxScroll, setMaxScroll] = useState(0);
  const scrollXRef = useRef(0);
  const animFrameRef = useRef<number>(0);
  const lockedRef = useRef(false);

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

  // Smooth scroll apply via rAF
  const applyScroll = useCallback((target: number) => {
    cancelAnimationFrame(animFrameRef.current);
    const track = trackRef.current;
    if (!track) return;

    const animate = () => {
      const current = track.scrollLeft;
      const diff = target - current;
      if (Math.abs(diff) < 0.5) {
        track.scrollLeft = target;
        return;
      }
      track.scrollLeft += diff * 0.18;
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animFrameRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || maxScroll <= 0) return;
    // Skip the wheel-hijack scroll behaviour on touch/small screens —
    // wheel events don't fire on touch and the rAF + listener wastes
    // main-thread time. Touch users get native horizontal swipe instead.
    const isTouch = typeof window !== "undefined" &&
      (window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 1024);
    if (isTouch) {
      const track = trackRef.current;
      if (track) track.style.overflowX = "auto";
      return;
    }

    const handleWheel = (e: WheelEvent) => {
      const rect = section.getBoundingClientRect();
      // Lock when the section title area is near the top of the viewport
      const sectionVisible = rect.top <= 20 && rect.bottom >= window.innerHeight * 0.6;

      if (!sectionVisible) {
        lockedRef.current = false;
        return;
      }

      const delta = e.deltaY;
      const currentX = scrollXRef.current;

      // Scrolling down, not at end
      if (delta > 0 && currentX < maxScroll - 1) {
        e.preventDefault();
        lockedRef.current = true;
        const newX = Math.min(currentX + Math.abs(delta) * 1.5, maxScroll);
        scrollXRef.current = newX;
        applyScroll(newX);
        updateProgressBar(newX);
        return;
      }

      // Scrolling up, not at start
      if (delta < 0 && currentX > 1) {
        e.preventDefault();
        lockedRef.current = true;
        const newX = Math.max(currentX - Math.abs(delta) * 1.5, 0);
        scrollXRef.current = newX;
        applyScroll(newX);
        updateProgressBar(newX);
        return;
      }

      lockedRef.current = false;
    };

    const updateProgressBar = (x: number) => {
      const bar = section.querySelector("[data-progress]") as HTMLElement;
      if (bar) {
        bar.style.width = `${(x / maxScroll) * 100}%`;
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [maxScroll, applyScroll]);

  return (
    <section ref={sectionRef} className="py-16">
      <div className="container mx-auto px-4">
        <h2 className="mb-8">{title}</h2>
        <div className="border-2 border-muted p-4">
          <div
            ref={trackRef}
            className="flex gap-4 md:gap-6 pb-4"
            style={{ overflow: "hidden" }}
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
                  images={p.images}
                />
              </div>
            ))}
          </div>
          {maxScroll > 0 && (
            <div className="mt-4 h-[2px] bg-border relative">
              <div
                data-progress
                className="absolute top-0 left-0 h-full bg-foreground"
                style={{ width: "0%", transition: "width 0.15s ease-out" }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ProductCarousel;
