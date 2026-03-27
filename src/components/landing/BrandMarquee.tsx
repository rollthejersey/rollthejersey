import { useEffect, useRef } from "react";

const brands = [
  "NIKE", "ADIDAS", "PUMA", "NEW BALANCE", "UMBRO",
  "KAPPA", "UNDER ARMOUR", "REEBOK", "HUMMEL", "JOMA",
  "NIKE", "ADIDAS", "PUMA", "NEW BALANCE", "UMBRO",
  "KAPPA", "UNDER ARMOUR", "REEBOK", "HUMMEL", "JOMA",
];

const BrandMarquee = () => {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let raf: number;
    let pos = 0;
    const speed = 0.5;

    const animate = () => {
      pos -= speed;
      if (Math.abs(pos) >= track.scrollWidth / 2) pos = 0;
      track.style.transform = `translateX(${pos}px)`;
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="py-6 border-y border-border overflow-hidden bg-background">
      <div
        ref={trackRef}
        className="flex items-center gap-12 whitespace-nowrap will-change-transform"
        style={{ width: "max-content" }}
      >
        {brands.map((b, i) => (
          <span
            key={i}
            className="text-xs sm:text-sm uppercase tracking-[0.3em] text-muted-foreground font-normal select-none"
          >
            {b}
          </span>
        ))}
      </div>
    </section>
  );
};

export default BrandMarquee;
