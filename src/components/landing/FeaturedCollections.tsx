import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const FeaturedCollections = () => {
  const { data: categories = [] } = useCategories();
  const top = categories.slice(0, 4);

  if (top.length === 0) return null;

  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">Collections</p>
            <h2 className="text-[clamp(1.25rem,3vw,2.25rem)]">Shop by Category</h2>
          </div>
          <Link
            to="/category/football"
            className="hidden sm:inline-block text-xs uppercase tracking-[0.2em] border-b border-foreground pb-1 hover:text-muted-foreground transition-colors font-normal"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {top.map((cat, i) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className={`group relative overflow-hidden bg-secondary ${
                i === 0 ? "col-span-2 row-span-2 aspect-square" : "aspect-[3/4]"
              }`}
            >
              {cat.image_url && (
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              )}
              <div className="absolute inset-0 bg-foreground/20 group-hover:bg-foreground/30 transition-colors duration-300" />
              <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6">
                <span className="text-background text-sm md:text-base uppercase tracking-[0.2em] font-normal">
                  {cat.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCollections;
