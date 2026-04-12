import { useEffect, useRef } from "react";

interface Props {
  logos?: string[] | null;
}

const BrandMarquee = ({ logos }: Props) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const validLogos = (logos ?? []).filter((l) => l);
  const hasLogos = validLogos.length > 0;

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !hasLogos) return;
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
  }, [hasLogos, validLogos.length]);

  if (!hasLogos) return null;

  const doubled = [...validLogos, ...validLogos];

  return (
    <section className="py-6 border-y border-border overflow-hidden bg-background">
      <div
        ref={trackRef}
        className="flex items-center gap-12 whitespace-nowrap will-change-transform"
        style={{ width: "max-content" }}
      >
        {doubled.map((logo, i) => (
          <img
            key={i}
            src={logo}
            alt="Brand"
            className="h-8 sm:h-10 md:h-12 w-auto object-contain select-none"
            loading="lazy"
          />
        ))}
      </div>
    </section>
  );
};

export default BrandMarquee;
