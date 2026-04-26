import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { FAQ } from "@/hooks/useFAQs";

interface FAQSectionProps {
  faqs: FAQ[];
  title?: string;
  subtitle?: string;
}

const FAQSection = ({ faqs, title = "Frequently Asked Questions", subtitle }: FAQSectionProps) => {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section className="bg-background py-12 md:py-20">
      <div className="container mx-auto px-4 max-w-3xl">
        {title && (
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-3xl md:text-4xl mb-3">{title}</h2>
            {subtitle && (
              <p className="text-muted-foreground text-base font-normal">{subtitle}</p>
            )}
          </div>
        )}
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((f) => (
            <AccordionItem key={f.id} value={f.id} className="border-border">
              <AccordionTrigger className="text-left text-base md:text-lg hover:no-underline">
                {f.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground font-normal text-sm md:text-base leading-relaxed">
                {f.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

export default FAQSection;