import { Link } from "react-router-dom";

interface SectionHeaderProps {
  label?: string;
  title: string;
  viewAllLink?: string;
  center?: boolean;
}

const SectionHeader = ({ label, title, viewAllLink, center }: SectionHeaderProps) => (
  <div className={`flex items-end justify-between mb-8 md:mb-10 ${center ? "flex-col items-center text-center" : ""}`}>
    <div className={center ? "text-center" : ""}>
      {label && (
        <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.7rem,1.2vw,1rem)]">{label}</p>
      )}
      <h2 className="text-2xl inline-block"><span className="bg-secondary px-3 py-1 -mx-3">{title}</span></h2>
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
