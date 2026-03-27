import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const PromoSection = () => {
  const { data: splitData } = useSiteConfig("split_section");
  const split = (splitData as any) ?? {
    title: "Retro Classics",
    description: "Relive legendary moments with our curated collection of vintage jerseys from the golden eras of football.",
    image_url: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800&q=80",
    button_text: "Explore Retro",
    button_link: "/category/retro",
  };

  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
          <div className="aspect-[4/5] md:aspect-auto">
            <img
              src={split.image_url}
              alt={split.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="flex flex-col justify-center p-8 md:p-16 lg:p-20 bg-secondary">
            <p className="uppercase tracking-[0.3em] text-muted-foreground mb-4 font-normal text-base">
              Featured
            </p>
            <h2 className="mb-4">{split.title}</h2>
            <p className="text-muted-foreground mb-8 max-w-md font-normal text-base leading-relaxed">
              {split.description}
            </p>
            <Link to={split.button_link}>
              <Button arrow>{split.button_text}</Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PromoSection;
