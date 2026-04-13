import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const FeaturedCollections = () => {
  const { data: categories = [] } = useCategories();

  if (categories.length === 0) return null;

  return (
    <section className="border-b border-border bg-background">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-6 md:gap-10 overflow-x-auto scrollbar-hide py-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="text-xs md:text-sm uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
              style={{ fontFamily: "'Viga', sans-serif" }}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCollections;
