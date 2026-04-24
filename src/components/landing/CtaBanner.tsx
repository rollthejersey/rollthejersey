import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const CtaBanner = () => {
  const { data: ctaData } = useSiteConfig("cta_section");
  const cta = ctaData as any;

  if (!cta) return null;

  return (
    <section className="py-20 md:py-28 bg-foreground text-background">
      <div className="container mx-auto px-4 text-center">
        <p className="uppercase tracking-[0.3em] text-background/50 mb-4 font-normal text-[clamp(0.65rem,1vw,0.75rem)]">
          Don't Miss Out
        </p>
        <h2 className="text-background mb-4 max-w-2xl mx-auto text-[clamp(1.25rem,3vw,2.25rem)]">{cta.title}</h2>
        <p className="text-background/60 mb-10 max-w-lg mx-auto font-normal leading-relaxed text-[clamp(0.8rem,1.5vw,1rem)]">
          {cta.description}
        </p>
        <Link to={cta.button_link}>
          <Button
            className="bg-background text-foreground border-background relative overflow-hidden before:absolute before:inset-0 before:bg-secondary before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-secondary-foreground"
            arrow
          >
            {cta.button_text}
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default CtaBanner;
