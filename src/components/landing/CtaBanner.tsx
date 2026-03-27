import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const CtaBanner = () => {
  const { data: ctaData } = useSiteConfig("cta_section");
  const cta = (ctaData as any) ?? {
    title: "Join the Club",
    description: "Create your account to track orders, save your favorites, and get early access to drops.",
    button_text: "Create Account",
    button_link: "/auth",
  };

  return (
    <section className="py-20 md:py-28 bg-foreground text-background">
      <div className="container mx-auto px-4 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-background/50 mb-4 font-normal">
          Don't Miss Out
        </p>
        <h2 className="text-background mb-4 max-w-2xl mx-auto">{cta.title}</h2>
        <p className="text-background/60 mb-10 max-w-lg mx-auto font-normal text-base leading-relaxed">
          {cta.description}
        </p>
        <Link to={cta.button_link}>
          <Button
            className="bg-background text-foreground hover:bg-background/90"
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
