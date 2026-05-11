import { useEffect } from "react";

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: "website" | "article" | "product";
  jsonLd?: Record<string, any> | Record<string, any>[];
  noindex?: boolean;
  imageAlt?: string;
  locale?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  prevUrl?: string;
  nextUrl?: string;
}

const SITE_NAME = "Roll The Jersey";
const BASE_URL = "https://www.rollthejersey.com";
const DEFAULT_OG_IMAGE = "https://storage.googleapis.com/gpt-engineer-file-uploads/PetUbAm14cOgN8k1ShfG2EDnz1D2/social-images/social-1776367138512-Screenshot_5.webp";

const buildFullUrl = (path?: string) => {
  if (!path) return `${BASE_URL}/`;
  if (/^https?:\/\//i.test(path)) return path.replace(/^http:\/\//i, "https://");
  return `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const buildTitle = (title?: string) => {
  if (!title) return `${SITE_NAME} — Premium Sports Jerseys`;
  return title.toLowerCase().includes(SITE_NAME.toLowerCase()) ? title : `${title} — ${SITE_NAME}`;
};

const SEOHead = ({
  title,
  description,
  keywords,
  image,
  url,
  type = "website",
  jsonLd,
  noindex,
  imageAlt,
  locale = "en_US",
  publishedTime,
  modifiedTime,
  author,
  prevUrl,
  nextUrl,
}: SEOHeadProps) => {
  useEffect(() => {
    const fullTitle = buildTitle(title);
    const fullUrl = buildFullUrl(url);
    const cleanDescription = description?.trim();
    const cleanKeywords = keywords?.trim();
    document.title = fullTitle;

    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    const removeMeta = (attr: string, key: string) => {
      document.querySelector(`meta[${attr}="${key}"]`)?.remove();
    };

    const setLink = (rel: string, href: string, extraAttr?: { name: string; value: string }) => {
      const selector = extraAttr
        ? `link[rel="${rel}"][${extraAttr.name}="${extraAttr.value}"]`
        : `link[rel="${rel}"]`;
      let el = document.querySelector(selector) as HTMLLinkElement;
      if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", rel);
        if (extraAttr) el.setAttribute(extraAttr.name, extraAttr.value);
        document.head.appendChild(el);
      }
      el.setAttribute("href", href);
    };

    if (cleanDescription) {
      setMeta("name", "description", cleanDescription);
      setMeta("property", "og:description", cleanDescription);
      setMeta("name", "twitter:description", cleanDescription);
    }
    if (cleanKeywords) setMeta("name", "keywords", cleanKeywords);
    else removeMeta("name", "keywords");

    setMeta("property", "og:title", fullTitle);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("property", "og:type", type);
    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:locale", locale);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:site", "@rollthejersey");
    setMeta("name", "twitter:creator", "@rollthejersey");
    setMeta("name", "application-name", SITE_NAME);
    setMeta("name", "apple-mobile-web-app-title", SITE_NAME);
    setMeta("name", "format-detection", "telephone=no");

    // Robots
    setMeta(
      "name",
      "robots",
      noindex
        ? "noindex, nofollow"
        : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
    );
    setMeta("name", "googlebot", noindex ? "noindex, nofollow" : "index, follow");
    setMeta("name", "bingbot", noindex ? "noindex, nofollow" : "index, follow");

    const ogImage = image || DEFAULT_OG_IMAGE;
    setMeta("property", "og:image", ogImage);
    setMeta("property", "og:image:secure_url", ogImage);
    setMeta("property", "og:image:width", "1200");
    setMeta("property", "og:image:height", "630");
    setMeta("property", "og:image:alt", imageAlt || fullTitle);
    setMeta("name", "twitter:image", ogImage);
    setMeta("name", "twitter:image:alt", imageAlt || fullTitle);

    removeMeta("property", "article:published_time");
    removeMeta("property", "article:modified_time");
    if (type === "article" && publishedTime) setMeta("property", "article:published_time", publishedTime);
    if (type === "article" && modifiedTime) setMeta("property", "article:modified_time", modifiedTime);
    if (author) setMeta("name", "author", author);

    setMeta("property", "og:url", fullUrl);
    setMeta("name", "twitter:url", fullUrl);

    // Canonical
    setLink("canonical", fullUrl);

    // hreflang (single locale today, but signal x-default for SEO completeness)
    setLink("alternate", fullUrl, { name: "hreflang", value: "en" });
    setLink("alternate", fullUrl, { name: "hreflang", value: "x-default" });

    // Pagination signals
    const prevEl = document.querySelector('link[rel="prev"]');
    if (prevEl) prevEl.remove();
    const nextEl = document.querySelector('link[rel="next"]');
    if (nextEl) nextEl.remove();
    if (prevUrl) setLink("prev", buildFullUrl(prevUrl));
    if (nextUrl) setLink("next", buildFullUrl(nextUrl));

    // JSON-LD
    const existingLd = document.getElementById("seo-jsonld");
    if (existingLd) existingLd.remove();

    if (!noindex || jsonLd) {
      const baseJsonLd = noindex ? [] : [
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": `${BASE_URL}/#organization`,
          "name": SITE_NAME,
          "url": `${BASE_URL}/`,
          "logo": DEFAULT_OG_IMAGE,
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "@id": `${BASE_URL}/#website`,
          "name": SITE_NAME,
          "url": `${BASE_URL}/`,
          "publisher": { "@id": `${BASE_URL}/#organization` },
          "potentialAction": {
            "@type": "SearchAction",
            "target": `${BASE_URL}/shop?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": type === "article" ? "Article" : "WebPage",
          "@id": `${fullUrl}#webpage`,
          "url": fullUrl,
          "name": fullTitle,
          "description": cleanDescription,
          "keywords": cleanKeywords,
          "isPartOf": { "@id": `${BASE_URL}/#website` },
          "publisher": { "@id": `${BASE_URL}/#organization` },
          "datePublished": publishedTime,
          "dateModified": modifiedTime,
          "inLanguage": locale.replace("_", "-"),
        },
      ];
      const pageJsonLd = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
      const script = document.createElement("script");
      script.id = "seo-jsonld";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify([...baseJsonLd, ...pageJsonLd]);
      document.head.appendChild(script);
    }

    return () => {
      const ld = document.getElementById("seo-jsonld");
      if (ld) ld.remove();
    };
  }, [title, description, keywords, image, url, type, jsonLd, noindex, imageAlt, locale, publishedTime, modifiedTime, author, prevUrl, nextUrl]);

  return null;
};

export { SITE_NAME, BASE_URL };
export default SEOHead;
