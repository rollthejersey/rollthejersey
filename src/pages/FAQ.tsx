import SEOHead, { BASE_URL } from "@/components/SEOHead";
import FAQSection from "@/components/FAQSection";
import { useFAQs, buildFAQJsonLd } from "@/hooks/useFAQs";
import { useSEOConfig } from "@/hooks/useSEO";

const FAQPage = () => {
  const { data: faqs = [], isLoading } = useFAQs("all");
  const { data: seo } = useSEOConfig("faq");
  const faqLd = buildFAQJsonLd(faqs);

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
        { "@type": "ListItem", position: 2, name: "FAQ", item: `${BASE_URL}/faq` },
      ],
    },
    ...(faqLd ? [faqLd] : []),
  ];

  return (
    <div className="animate-fade-in">
      <SEOHead
        title={seo?.title || "Frequently Asked Questions"}
        description={
          seo?.description ||
          "Answers to common questions about jerseys, shipping, returns, and authenticity at Roll The Jersey."
        }
        keywords={seo?.keywords || "jersey FAQ, jersey shipping, jersey returns, authentic jersey, Roll The Jersey help"}
        url={seo?.canonicalUrl || "/faq"}
        jsonLd={ld}
      />
      <div className="container mx-auto px-4 pt-10 md:pt-16">
        <p className="text-muted-foreground uppercase tracking-wide mb-2 text-[clamp(0.65rem,1.2vw,0.875rem)] font-normal text-center">
          Home / FAQ
        </p>
        <h1 className="text-[clamp(1.5rem,4vw,2.75rem)] text-center">Frequently Asked Questions</h1>
      </div>
      {isLoading ? (
        <div className="container mx-auto px-4 py-16 text-center text-muted-foreground text-sm">
          Loading…
        </div>
      ) : faqs.length === 0 ? (
        <div className="container mx-auto px-4 py-16 text-center text-muted-foreground text-sm">
          No FAQs available yet.
        </div>
      ) : (
        <FAQSection faqs={faqs} title="" />
      )}
    </div>
  );
};

export default FAQPage;