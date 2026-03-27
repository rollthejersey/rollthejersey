import { Link } from "react-router-dom";

const defaultLeagues = [
  { name: "Premier League", slug: "premier-league", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/f/f2/Premier_League_Logo.svg/280px-Premier_League_Logo.svg.png" },
  { name: "La Liga", slug: "la-liga", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/LaLiga_EA_Sports_2023_Vertical_Logo.svg/200px-LaLiga_EA_Sports_2023_Vertical_Logo.svg.png" },
  { name: "Serie A", slug: "serie-a", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Serie_A_logo_2022.svg/200px-Serie_A_logo_2022.svg.png" },
  { name: "Bundesliga", slug: "bundesliga", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/d/df/Bundesliga_logo_%282017%29.svg/200px-Bundesliga_logo_%282017%29.svg.png" },
  { name: "Ligue 1", slug: "ligue-1", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Ligue1.svg/200px-Ligue1.svg.png" },
  { name: "Champions League", slug: "champions-league", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/b/bf/UEFA_Champions_League_logo_2024.svg/200px-UEFA_Champions_League_logo_2024.svg.png" },
];

interface Props {
  leagues?: { name: string; slug: string; logo: string }[] | null;
}

const LeagueCategories = ({ leagues }: Props) => {
  const items = leagues && leagues.length > 0 ? leagues : defaultLeagues;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8 md:mb-10">
          <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-sm">Browse</p>
          <h2>Shop Your Favorite League</h2>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4 md:gap-6">
          {items.map((league, i) => (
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
