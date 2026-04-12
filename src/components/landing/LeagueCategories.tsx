import { Link } from "react-router-dom";
import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface League {
  name: string;
  slug: string;
  logo: string;
}

interface Props {
  leagues?: League[] | null;
}

const LeagueCategories = ({ leagues }: Props) => {
  if (!leagues || leagues.length === 0) return null;

  const showCarousel = leagues.length > 6;
  const [current, setCurrent] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef(0);

  const pageSize = 6;
  const totalPages = Math.ceil(leagues.length / pageSize);

  const next = useCallback(() => setCurrent((p) => (p + 1) % totalPages), [totalPages]);
  const prev = useCallback(() => setCurrent((p) => (p - 1 + totalPages) % totalPages), [totalPages]);

  // Auto-advance carousel
  useEffect(() => {
    if (!showCarousel) return;
    const id = setInterval(next, 5000);
    return () => clearInterval(id);
  }, [showCarousel, next]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) diff > 0 ? next() : prev();
  };

  const visibleLeagues = showCarousel
    ? leagues.slice(current * pageSize, current * pageSize + pageSize)
    : leagues;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8 md:mb-10">
          <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">
            Browse
          </p>
          <h2 className="text-[clamp(1.25rem,3vw,2.25rem)]">Shop Your Favorite League</h2>
        </div>

        <div className="relative">
          {showCarousel && (
            <>
              <button
                onClick={prev}
                className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 p-2 bg-background border border-border hover:bg-secondary transition-colors"
                aria-label="Previous leagues"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={next}
                className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 p-2 bg-background border border-border hover:bg-secondary transition-colors"
                aria-label="Next leagues"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            ref={trackRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="grid grid-cols-3 md:grid-cols-6 gap-4 md:gap-6 transition-opacity duration-300"
          >
            {visibleLeagues.map((league, i) => (
              <Link
                key={`${league.slug || league.name}-${i}-${current}`}
                to={league.slug ? `/category/${league.slug}` : "#"}
                className="group flex flex-col items-center gap-3"
              >
                {/* Logo box */}
                <div className="w-full aspect-square border border-border bg-secondary/50 hover:bg-secondary/80 flex items-center justify-center p-4 md:p-5 transition-all duration-200 group-hover:border-foreground/20">
                  {league.logo ? (
                    <img
                      src={league.logo}
                      alt={league.name}
                      className="w-16 h-16 md:w-20 md:h-20 object-contain transition-transform duration-200 group-hover:scale-110"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-16 h-16 md:w-20 md:h-20 bg-muted/50 flex items-center justify-center text-muted-foreground text-xs">
                      No Logo
                    </div>
                  )}
                </div>
                {/* Name outside box */}
                <span className="text-[11px] md:text-xs uppercase tracking-[0.15em] font-normal text-center leading-tight text-foreground">
                  {league.name}
                </span>
              </Link>
            ))}
          </div>

          {/* Carousel dots */}
          {showCarousel && totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`w-2 h-2 transition-all duration-200 ${i === current ? "bg-foreground w-6" : "bg-muted-foreground/40"}`}
                  aria-label={`Go to page ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default LeagueCategories;
