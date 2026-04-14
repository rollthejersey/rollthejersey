import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const FeaturedCollections = () => {
  const { data: categories = [] } = useCategories();

  if (categories.length === 0) return null;

  return (
    <section className="border-b border-border bg-background lg:hidden">
      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex flex-wrap md:justify-center">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="font-sans text-[11px] md:text-base uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap py-3 px-2 w-[25%] md:w-auto md:px-6 text-center"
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
