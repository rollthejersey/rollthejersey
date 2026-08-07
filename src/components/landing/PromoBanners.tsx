import LazyImage from "@/components/LazyImage";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface BannerData {
  title: string;
  subtitle: string;
  image: string;
  link: string;
  buttonText: string;
}

interface Props {
  promos?: BannerData[] | null;
}

const PromoBanners = ({ promos }: Props) => {
  if (!promos || promos.length === 0) return null;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promos.map((promo, i) => (
            <Link key={i} to={promo.link} className="group relative block overflow-hidden aspect-[16/9] md:aspect-[2/1]">
              <img
                src={promo.image}
                alt={promo.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-foreground/40" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <p className="text-background/70 uppercase tracking-[0.3em] mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">{promo.subtitle}</p>
                <h3 className="text-background font-medium mb-4 text-xl">{promo.title}</h3>
                <Button className="bg-background text-foreground before:bg-secondary hover:text-secondary-foreground" arrow>
                  {promo.buttonText}
                </Button>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoBanners;
