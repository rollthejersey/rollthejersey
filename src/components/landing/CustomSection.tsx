import { Link } from "react-router-dom";
import AnimatedText, { LabelAnimationKind } from "./AnimatedText";

interface CustomSectionProps {
  title: string;
  subtitle: string;
  image: string;
  ctaText: string;
  ctaLink: string;
  /** Animation applied to the title (and subtitle when applicable). */
  titleAnimation?: LabelAnimationKind;
  /** Animation duration in seconds. */
  animationSpeed?: number;
}

const CustomSection = ({
  title,
  subtitle,
  image,
  ctaText,
  ctaLink,
  titleAnimation = "none",
  animationSpeed,
}: CustomSectionProps) => {
  if (!title) return null;

  const hasImage = image && image.trim().length > 0;

  return (
    <section className="py-12 md:py-16 px-6 md:px-12 animate-fade-in">
      <div className="max-w-7xl mx-auto">
        <div className={`grid ${hasImage ? "md:grid-cols-2" : ""} gap-8 items-center`}>
          {hasImage && (
            <div className="overflow-hidden border border-border">
              <img
                src={image}
                alt={title}
                className="w-full h-auto object-contain max-h-[400px] transition-transform duration-500 hover:scale-105"
                loading="lazy"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            </div>
          )}
          <div className={hasImage ? "" : "text-center"}>
            {subtitle && (
              <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">
                {subtitle}
              </p>
            )}
            <h2 className="mb-4 text-[clamp(1.25rem,3vw,2rem)]">
              <AnimatedText text={title} animation={titleAnimation} speed={animationSpeed} />
            </h2>
            {ctaText && ctaLink && (
              <Link
                to={ctaLink}
                className="inline-block uppercase tracking-widest border border-foreground px-6 py-3 hover:bg-foreground hover:text-background transition-colors text-[clamp(0.7rem,1.2vw,0.875rem)]"
              >
                {ctaText}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CustomSection;
