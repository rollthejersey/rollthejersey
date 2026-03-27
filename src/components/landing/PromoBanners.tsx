import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface BannerData {
  title: string;
  subtitle: string;
  image: string;
  link: string;
  buttonText: string;
}

const defaultPromos: BannerData[] = [
  {
    title: "Eid Special 50% OFF",
    subtitle: "Limited Time",
    image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80",
    link: "/category/football",
    buttonText: "Shop Now",
  },
  {
    title: "Season Clearance 40% OFF",
    subtitle: "While Stocks Last",
    image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800&q=80",
    link: "/category/retro",
    buttonText: "Grab Deals",
  },
];

interface Props {
  promos?: BannerData[] | null;
}

const PromoBanners = ({ promos }: Props) => {
  const items = promos && promos.length > 0 ? promos : defaultPromos;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((promo, i) => (
            <Link key={i} to={promo.link} className="group relative block overflow-hidden aspect-[16/9] md:aspect-[2/1]">
              <img
                src={promo.image}
                alt={promo.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-foreground/40" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <p className="text-background/70 text-xs uppercase tracking-[0.3em] mb-2 font-normal">{promo.subtitle}</p>
                <h3 className="text-background text-xl md:text-3xl font-semibold mb-4">{promo.title}</h3>
                <Button className="bg-background text-foreground hover:bg-background/90" arrow>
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
