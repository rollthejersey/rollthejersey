import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const HeroSection = () => (
  <section className="relative w-full h-[80vh] overflow-hidden bg-foreground">
    <img
      src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1600&q=80"
      alt="Hero jersey"
      className="absolute inset-0 w-full h-full object-cover opacity-60"
    />
    <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4">
      <h1 className="text-background text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight max-w-3xl">
        Roll with Style
      </h1>
      <p className="text-background/80 mt-4 text-lg md:text-xl font-light max-w-lg">
        Premium authentic jerseys from the world's greatest teams
      </p>
      <Link to="/category/football" className="mt-8">
        <Button size="lg" className="bg-background text-foreground hover:bg-background/90" arrow>
          Shop Now
        </Button>
      </Link>
    </div>
  </section>
);

export default HeroSection;
