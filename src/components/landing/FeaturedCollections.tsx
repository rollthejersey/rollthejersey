import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const FeaturedCollections = () => {
  const { data: categories = [] } = useCategories();

  if (categories.length === 0) return null;

  return (
    <section className="border-b border-border bg-background">
      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex gap-0 min-w-max">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="font-sans text-xs uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap py-3 px-4"
              style={{ minWidth: 'calc(100vw / 3)' }}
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
