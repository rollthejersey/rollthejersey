interface Props {
  logos?: string[] | null;
}

const BrandMarquee = ({ logos }: Props) => {
  const validLogos = (logos ?? []).filter((l) => l);
  const hasLogos = validLogos.length > 0;

  if (!hasLogos) return null;

  const doubled = [...validLogos, ...validLogos];
  // Duration scales with logo count so speed stays constant regardless of set size.
  const durationSec = Math.max(20, validLogos.length * 4);

  return (
    <section
      className="py-6 border-y border-border overflow-hidden bg-background"
      style={{ contentVisibility: "auto", containIntrinsicSize: "120px" } as React.CSSProperties}
    >
      <div
        className="flex items-center gap-12 whitespace-nowrap will-change-transform brand-marquee-track"
        style={{ width: "max-content", animationDuration: `${durationSec}s` }}
      >
        {doubled.map((logo, i) => (
          <img
            key={i}
            src={logo}
            alt="Brand"
            className="h-8 sm:h-10 md:h-12 w-auto object-contain select-none"
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
    </section>
  );
};

export default BrandMarquee;
