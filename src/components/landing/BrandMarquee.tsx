import { useEffect, useRef } from "react";

const fallbackBrands = [
  "NIKE", "ADIDAS", "PUMA", "NEW BALANCE", "UMBRO",
  "KAPPA", "UNDER ARMOUR", "REEBOK", "HUMMEL", "JOMA",
];

interface Props {
  logos?: string[] | null;
}

const BrandMarquee = ({ logos }: Props) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const hasLogos = logos && logos.length > 0 && logos.some((l) => l);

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
  }, [logos]);

  // Double items for seamless loop
  const renderItems = () => {
    if (hasLogos) {
      const validLogos = logos!.filter((l) => l);
      const doubled = [...validLogos, ...validLogos];
      return doubled.map((logo, i) => (
        <img
          key={i}
          src={logo}
          alt="Brand"
          className="h-8 sm:h-10 md:h-12 w-auto object-contain select-none"
          loading="lazy"
        />
      ));
    }
    const doubled = [...fallbackBrands, ...fallbackBrands];
    return doubled.map((b, i) => (
      <span
        key={i}
        className="text-xs sm:text-sm uppercase tracking-[0.3em] text-muted-foreground font-normal select-none"
      >
        {b}
      </span>
    ));
  };

  return (
    <section className="py-6 border-y border-border overflow-hidden bg-background">
      <div
        ref={trackRef}
        className="flex items-center gap-12 whitespace-nowrap will-change-transform"
        style={{ width: "max-content" }}
      >
        {renderItems()}
      </div>
    </section>
  );
};

export default BrandMarquee;
