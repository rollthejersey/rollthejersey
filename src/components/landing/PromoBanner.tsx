import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const PromoBanner = () => (
  <section className="relative overflow-hidden">
    <div className="container mx-auto px-4">
      <div className="relative bg-secondary overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 min-h-[300px] md:min-h-[400px]">
          <div className="flex flex-col justify-center p-8 md:p-16 lg:p-20 order-2 md:order-1">
            <p className="uppercase tracking-[0.3em] text-muted-foreground mb-3 font-normal text-[clamp(0.65rem,1vw,0.75rem)]">
              Limited Edition
            </p>
            <h2 className="mb-3 text-[clamp(1.25rem,3vw,2.25rem)]">Season 2026</h2>
            <p className="text-muted-foreground font-normal mb-8 max-w-sm leading-relaxed text-[clamp(0.8rem,1.5vw,1rem)]">
              Fresh kits from the world's top clubs. Be first to wear the latest designs — limited stock available.
            </p>
            <Link to="/category/football">
              <Button arrow>Shop New Season</Button>
            </Link>
          </div>
          <div className="relative aspect-[4/3] md:aspect-auto order-1 md:order-2">
            <img
              src="https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&q=80"
              alt="New season jerseys"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default PromoBanner;
