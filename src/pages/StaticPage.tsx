import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

// Convert any Google Maps URL (share link, place URL, etc.) into a valid embeddable URL.
const normalizeMapUrl = (url: string): string => {
  if (!url) return url;
  const trimmed = url.trim();
  // If it's already an iframe snippet, extract the src
  const iframeMatch = trimmed.match(/<iframe[^>]*src=["']([^"']+)["']/i);
  if (iframeMatch) return iframeMatch[1];
  // Already an embed URL
  if (/google\.[^/]+\/maps\/embed/i.test(trimmed)) return trimmed;
  // Convert standard maps URLs to embed via the public ?q= embed (no API key needed)
  if (/google\.[^/]+\/maps/i.test(trimmed) || /maps\.app\.goo\.gl/i.test(trimmed) || /goo\.gl\/maps/i.test(trimmed)) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(trimmed)}&output=embed`;
  }
  return trimmed;
};

const StaticPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: seo } = useSEOConfig("page", slug);

  const { data: page, isLoading } = useQuery({
    queryKey: ["static-page", slug],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("static_pages")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .single();
      return data;
    },
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </MainLayout>
    );
  }

  if (!page) {
    return (
      <MainLayout>
        <SEOHead title="Page Not Found" description="This page does not exist." noindex />
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
            <p className="text-muted-foreground">The page you're looking for doesn't exist.</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  const description = (page.meta_description || page.content || page.title || "").toString().slice(0, 160);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
        { "@type": "ListItem", "position": 2, "name": page.title, "item": `${BASE_URL}/pages/${page.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": page.meta_title || page.title,
      "description": description,
      "url": `${BASE_URL}/pages/${page.slug}`,
      "inLanguage": page.language || "en",
      "isPartOf": { "@id": `${BASE_URL}/#website` },
      "datePublished": page.created_at,
      "dateModified": page.updated_at,
    },
  ];

  return (
    <MainLayout>
      <SEOHead
        title={seo?.title || page.title}
        description={seo?.description || description}
        keywords={seo?.keywords || undefined}
        image={seo?.ogImage || page.image_url || undefined}
        imageAlt={page.title}
        url={seo?.canonicalUrl || `/pages/${page.slug}`}
        modifiedTime={page.updated_at}
        publishedTime={page.created_at}
        jsonLd={ld}
      />
      <div className="max-w-4xl mx-auto px-4 py-12">
        {page.image_url && (
          <img src={page.image_url} alt={page.title} className="w-full h-auto object-contain mb-8" />
        )}
        <h1 className="text-3xl font-bold mb-6">{page.title}</h1>
        
        {page.content && (
          <div className="border border-border rounded-md p-6 mb-8">
            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-foreground">
              {page.content}
            </div>
          </div>
        )}

        {page.map_embed_url && (
          <div className="mt-8">
            <iframe
              src={normalizeMapUrl(page.map_embed_url)}
              width="100%"
              height="450"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Store Location"
              className="w-full"
            />
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default StaticPage;
