import { Link } from "react-router-dom";

interface Props {
  leagues?: { name: string; slug: string; logo: string }[] | null;
}

const LeagueCategories = ({ leagues }: Props) => {
  if (!leagues || leagues.length === 0) return null;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8 md:mb-10">
          <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">Browse</p>
          <h2 className="text-[clamp(1.25rem,3vw,2.25rem)]">Shop Your Favorite League</h2>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4 md:gap-6">
          {leagues.map((league, i) => (
            <Link
              key={`${league.slug}-${i}`}
              to={`/category/${league.slug}`}
              className="group flex flex-col items-center gap-3 p-4 md:p-6 bg-secondary hover:bg-secondary/80 transition-colors duration-200"
            >
              <div className="w-12 h-12 md:w-16 md:h-16 flex items-center justify-center">
                <img
                  src={league.logo}
                  alt={league.name}
                  className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-110"
                  loading="lazy"
                />
              </div>
              <span className="text-[10px] md:text-xs uppercase tracking-[0.15em] font-normal text-center leading-tight">
                {league.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default LeagueCategories;
