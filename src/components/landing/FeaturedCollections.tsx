import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const FeaturedCollections = () => {
  const { data: categories = [] } = useCategories();

  if (categories.length === 0) return null;

  // Group categories into rows of 4 for mobile swipe
  const rows: typeof categories[] = [];
  for (let i = 0; i < categories.length; i += 4) {
    rows.push(categories.slice(i, i + 4));
  }

  return (
    <section className="border-b border-border bg-secondary lg:hidden">
      <div className="overflow-x-auto scrollbar-hide snap-x snap-mandatory">
        <div className="flex" style={{ width: `${rows.length * 100}%` }}>
          {rows.map((row, idx) => (
            <div
              key={idx}
              className="snap-start flex-shrink-0 grid grid-cols-4"
              style={{ width: `${100 / rows.length}%` }}
            >
              {row.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.1em] text-secondary-foreground hover:text-foreground transition-colors whitespace-nowrap py-3 sm:py-4 px-1 text-center"
                >
                  <span className="flex items-center justify-center w-full">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCollections;
