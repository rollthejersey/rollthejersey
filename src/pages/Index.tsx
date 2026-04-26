import HeroBanner from "@/components/landing/HeroBanner";
import BrandMarquee from "@/components/landing/BrandMarquee";
import LeagueCategories from "@/components/landing/LeagueCategories";
import FeaturedCollections from "@/components/landing/FeaturedCollections";
import ProductSection from "@/components/landing/ProductSection";
import PromoBanners from "@/components/landing/PromoBanners";
import PromoSection from "@/components/landing/PromoSection";
import FeatureStrip from "@/components/landing/FeatureStrip";
import ProductCarousel from "@/components/ProductCarousel";
import NewsletterSection from "@/components/landing/NewsletterSection";
import CtaBanner from "@/components/landing/CtaBanner";
import CustomSection from "@/components/landing/CustomSection";
import HeroBoxes from "@/components/landing/HeroBoxes";
import { useProducts } from "@/hooks/useProducts";
import { useLandingConfig } from "@/hooks/useLandingConfig";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";
import FAQSection from "@/components/FAQSection";
import { useFAQs, buildFAQJsonLd } from "@/hooks/useFAQs";

const DEFAULT_ORDER = [
  "hero", "categories", "marquee", "leagues", "heroBoxes", "promos", "customProductSections", "split", "customSections", "features", "newsletter", "cta",
];

const Index = () => {
  const { data: products = [] } = useProducts();
  const { data: cfg } = useLandingConfig();
  const { data: seo } = useSEOConfig("home");
  const { data: faqs = [] } = useFAQs("home");
  const faqLd = buildFAQJsonLd(faqs);

  const homeLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Roll The Jersey",
      "url": BASE_URL,
      "description": seo?.description || "Premium sports jerseys — football, cricket, basketball & retro kits.",
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${BASE_URL}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "itemListElement": [
        { "@type": "SiteNavigationElement", "position": 1, "name": "Shop All Jerseys", "url": `${BASE_URL}/shop` },
        { "@type": "SiteNavigationElement", "position": 2, "name": "Football Jerseys", "url": `${BASE_URL}/category/football` },
        { "@type": "SiteNavigationElement", "position": 3, "name": "Away Kits", "url": `${BASE_URL}/category/away-kits` },
        { "@type": "SiteNavigationElement", "position": 4, "name": "Home Kits", "url": `${BASE_URL}/category/home-kits` },
        { "@type": "SiteNavigationElement", "position": 5, "name": "Retro Classic", "url": `${BASE_URL}/category/retro-classic` },
        { "@type": "SiteNavigationElement", "position": 6, "name": "Contact Us", "url": `${BASE_URL}/pages/contact` },
      ],
    },
    ...(faqLd ? [faqLd] : []),
  ];

  const toggles = cfg?.toggles ?? {};
  const picks = cfg?.products ?? {};
  const deleted = cfg?.deleted ?? [];
  const rawOrder = cfg?.sectionOrder ?? DEFAULT_ORDER;
  // Ensure "categories" is always in the order (right after hero)
  const order = rawOrder.includes("categories")
    ? rawOrder
    : [rawOrder[0] ?? "hero", "categories", ...rawOrder.slice(1)];

  const show = (key: string) => !deleted.includes(key) && toggles[key] === true;

  const customSections = (cfg?.customSections ?? []).filter((s: any) => s.enabled);
  const customProductSections = (cfg?.customProductSections ?? []).filter((s: any) => s.enabled);

  const renderSection = (key: string) => {
    switch (key) {
      case "hero": return show("hero") ? <HeroBanner key={key} /> : null;
      case "categories": return <FeaturedCollections key={key} />;
      case "marquee": return show("marquee") ? <BrandMarquee key={key} logos={cfg?.brandLogos} /> : null;
      case "leagues": return show("leagues") ? <LeagueCategories key={key} /> : null;
      case "heroBoxes":
        return show("heroBoxes") ? <HeroBoxes key={key} groups={cfg?.heroBoxes ?? []} /> : null;
      case "promos": return show("promos") ? <PromoBanners key={key} promos={cfg?.promos} /> : null;
      case "split": return show("split") ? <PromoSection key={key} /> : null;
      case "customProductSections":
        return show("customProductSections") ? (
          <>
            {customProductSections.map((s: any) => {
              const sectionProducts = products.filter((p) => s.productIds?.includes(p.id));
              return (
                <ProductSection
                  key={s.id}
                  label={s.label}
                  title={s.title || s.name}
                  products={sectionProducts}
                  viewAllLink={s.viewAllLink}
                  columns={s.columns ?? 4}
                  labelAnimation={s.headerAnimation ?? "none"}
                />
              );
            })}
          </>
        ) : null;
      case "customSections":
        return show("customSections") ? (
          <>
            {customSections.map((s: any) => (
              <CustomSection
                key={s.id}
                title={s.title || s.name}
                subtitle={s.subtitle}
                image={s.image}
                ctaText={s.ctaText}
                ctaLink={s.ctaLink}
              />
            ))}
          </>
        ) : null;
      case "features": return show("features") ? <FeatureStrip key={key} /> : null;
      case "newsletter": return show("newsletter") ? <NewsletterSection key={key} /> : null;
      case "cta": return show("cta") ? <CtaBanner key={key} /> : null;
      default: return null;
    }
  };

  return (
    <div className="animate-fade-in">
      <SEOHead
        title={seo?.title}
        description={seo?.description || "Roll with Style, Wear the Jersey! Shop premium football, cricket, basketball & retro jerseys in Bangladesh."}
        keywords={seo?.keywords || "jersey, football jersey, sports jersey, cricket jersey, Bangladesh jersey shop"}
        image={seo?.ogImage}
        url="/"
        jsonLd={homeLd}
      />
      {order.map((key: string) => renderSection(key))}
      <FAQSection faqs={faqs} />
    </div>
  );
};

export default Index;
