import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const HeroSection = () => {
  const { data: hero } = useSiteConfig("hero");
  const h = (hero as any) ?? { title: "Roll with Style", subtitle: "Premium authentic jerseys from the world's greatest teams", image_url: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1600&q=80", button_text: "Shop Now", button_link: "/category/football" };

  return (
    <section className="relative w-full bg-foreground">
      <div className="relative w-full">
        <img
          src={h.image_url}
          alt="Hero jersey"
          className="w-full h-auto max-h-[80vh] object-contain mx-auto"
        />
        <div className="absolute inset-0 bg-foreground/40" />
      </div>
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-background text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight max-w-3xl">
          {h.title}
        </h1>
        <p className="text-background/80 mt-4 text-lg md:text-xl font-light max-w-lg">{h.subtitle}</p>
        <Link to={h.button_link} className="mt-8">
          <Button size="lg" className="bg-background text-foreground hover:bg-background/90" arrow>
            {h.button_text}
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default HeroSection;
