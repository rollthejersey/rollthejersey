import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type LabelAnimation = "none" | "glitch" | "typewriter" | "fire" | "box-outline" | "pulse-glow" | "shimmer";

interface SectionHeaderProps {
  label?: string;
  title: string;
  viewAllLink?: string;
  center?: boolean;
  showArrows?: boolean;
  canPrev?: boolean;
  canNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  labelAnimation?: LabelAnimation;
  /** Animation duration in seconds. Drives the `--label-anim-duration` CSS var. */
  animationSpeed?: number;
}

const ArrowButton = ({
  direction,
  active,
  onClick,
}: {
  direction: "left" | "right";
  active: boolean;
  onClick?: () => void;
}) => {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={active ? onClick : undefined}
      aria-label={direction === "left" ? "Previous" : "Next"}
      aria-disabled={!active}
      className={`hidden md:flex relative items-center justify-center w-10 h-10 rounded-full border-2 border-muted overflow-hidden transition-all duration-300 group/btn ${
        active
          ? "bg-secondary text-secondary-foreground hover:scale-110 cursor-pointer"
          : "bg-background text-foreground cursor-default"
      }`}
    >
      {active && (
        <span className="absolute inset-0 rounded-full bg-background scale-0 group-hover/btn:scale-100 transition-transform duration-500 ease-out" />
      )}
      <Icon
        className={`h-5 w-5 relative z-10 transition-transform duration-300 ${
          active
            ? direction === "left"
              ? "group-hover/btn:-translate-x-0.5 group-hover/btn:text-foreground"
              : "group-hover/btn:translate-x-0.5 group-hover/btn:text-foreground"
            : ""
        }`}
      />
    </button>
  );
};

const SectionHeader = ({
  label,
  title,
  viewAllLink,
  center,
  showArrows,
  canPrev,
  canNext,
  onPrev,
  onNext,
  labelAnimation = "none",
  animationSpeed,
}: SectionHeaderProps) => {
  const animClass =
    labelAnimation === "glitch" ? "animate-glitch"
    : labelAnimation === "typewriter" ? "animate-typewriter"
    : labelAnimation === "fire" ? "animate-fire"
    : labelAnimation === "box-outline" ? "animate-box-outline"
    : labelAnimation === "pulse-glow" ? "animate-pulse-glow"
    : labelAnimation === "shimmer" ? "animate-shimmer"
    : undefined;

  // Typewriter needs a width hint based on character count
  const speedVar: React.CSSProperties =
    typeof animationSpeed === "number" && animationSpeed > 0
      ? ({ ["--label-anim-duration" as any]: `${animationSpeed}s` } as React.CSSProperties)
      : {};
  const titleStyle: React.CSSProperties = {
    ...speedVar,
    ...(labelAnimation === "typewriter" ? { ["--tw-chars" as any]: `${title.length}ch` } : {}),
  };
  const labelStyle: React.CSSProperties = {
    ...speedVar,
    ...(labelAnimation === "typewriter" && label ? { ["--tw-chars" as any]: `${label.length}ch` } : {}),
  };

  return (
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
          <span className={animClass} style={labelStyle}>
            {label}
          </span>
        </p>
      )}
      <h2 className="text-2xl font-normal">
        <span className={animClass} style={titleStyle}>
          {title}
        </span>
      </h2>
    </div>
    {!center && (showArrows || viewAllLink) && (
      <div className="flex items-center gap-3">
        {showArrows && (
          <div className="flex items-center gap-2">
            <ArrowButton direction="left" active={!!canPrev} onClick={onPrev} />
            <ArrowButton direction="right" active={!!canNext} onClick={onNext} />
          </div>
        )}
        {viewAllLink && (
          <Link
            to={viewAllLink}
            className="hidden sm:inline-block uppercase tracking-[0.2em] border-b border-foreground pb-1 hover:text-muted-foreground transition-colors font-normal text-sm"
          >
            View All
          </Link>
        )}
      </div>
    )}
  </div>
  );
};

export default SectionHeader;
