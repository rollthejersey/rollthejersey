import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const FeaturedCollections = () => {
  const { data: categories = [] } = useCategories();

  if (categories.length === 0) return null;

  return (
    <section className="border-b border-border bg-background lg:hidden">
      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex gap-0 md:min-w-0 min-w-max md:justify-center md:flex-wrap">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="font-sans text-sm md:text-base uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap py-4 px-6 min-w-[calc(100vw/3)] md:min-w-0"
            >
              <span className="flex items-center justify-center w-full">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCollections;
