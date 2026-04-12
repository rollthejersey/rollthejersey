import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const HeroBanner = () => {
  const { data: hero } = useSiteConfig("hero");
  const h = hero as any;

  if (!h) return null;

  return (
    <section className="relative w-full overflow-hidden bg-foreground">
      <img
        src={h.image_url}
        alt="Hero banner"
        className="block w-full h-[70vh] md:h-[80vh] object-cover"
      />
      <div className="absolute inset-0 bg-foreground/40" />

      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 sm:px-6">
        {h.subtitle && (
          <span className="text-background/60 text-xs md:text-sm uppercase tracking-[0.4em] mb-4 font-normal">
            {h.subtitle}
          </span>
        )}
        <h1 className="text-background text-3xl md:text-5xl lg:text-7xl font-semibold tracking-tight max-w-4xl leading-[1.1]">
          {h.title}
        </h1>
        {h.subtitle && (
          <p className="text-background/70 mt-4 text-sm md:text-lg max-w-lg font-normal leading-relaxed">
            {h.subtitle}
          </p>
        )}
        {h.button_link && (
          <Link to={h.button_link} className="mt-8">
            <Button size="lg" className="bg-background text-foreground hover:bg-background/90" arrow>
              {h.button_text || "Shop Now"}
            </Button>
          </Link>
        )}
      </div>
    </section>
  );
};

export default HeroBanner;
