import LazyImage from "@/components/LazyImage";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const PromoSection = () => {
  const { data: splitData } = useSiteConfig("split_section");
  const split = splitData as any;

  if (!split) return null;

  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
          <div className="aspect-[4/5] md:aspect-auto">
            <LazyImage
              src={split.image_url}
              alt={split.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-8 md:p-16 lg:p-20 bg-secondary">
            <p className="uppercase tracking-[0.3em] text-muted-foreground mb-4 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">
              Featured
            </p>
            <h2 className="mb-4 text-[clamp(1.25rem,3vw,2.25rem)]">{split.title}</h2>
            <p className="text-muted-foreground mb-8 max-w-md font-normal leading-relaxed text-[clamp(0.8rem,1.5vw,1rem)]">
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
