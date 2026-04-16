import { Link } from "react-router-dom";

interface SectionHeaderProps {
  label?: string;
  title: string;
  viewAllLink?: string;
  center?: boolean;
}

const SectionHeader = ({ label, title, viewAllLink, center }: SectionHeaderProps) => (
  <div
    className={`relative mb-8 md:mb-10 bg-secondary w-screen left-1/2 -translate-x-1/2 ${
      center
        ? "flex flex-col items-center text-center py-3 px-[max(20px,calc((100vw-1400px)/2+2rem))]"
        : "flex items-center justify-between py-3 px-[max(20px,calc((100vw-1400px)/2+2rem))]"
    }`}
  >
    <div className={center ? "text-center" : ""}>
      {label && (
        <p className="uppercase tracking-[0.3em] text-muted-foreground mb-1 font-normal text-[clamp(0.7rem,1.2vw,1rem)]">
          {label}
        </p>
      )}
      <h2 className="text-2xl font-normal">{title}</h2>
    </div>
    {viewAllLink && !center && (
      <Link
        to={viewAllLink}
        className="hidden sm:inline-block uppercase tracking-[0.2em] border-b border-foreground pb-1 hover:text-muted-foreground transition-colors font-normal text-sm"
      >
        View All
      </Link>
    )}
  </div>
);

export default SectionHeader;
