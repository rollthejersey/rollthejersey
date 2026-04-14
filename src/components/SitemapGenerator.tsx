import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const BASE_URL = "https://rollthejersey.lovable.app";

/**
 * This component generates and serves a dynamic sitemap.
 * It runs once on mount, fetches all public URLs, and creates a downloadable sitemap.
 * In production with a custom domain, update BASE_URL.
 */
const SitemapGenerator = () => {
  useEffect(() => {
    const generate = async () => {
      const [productsRes, categoriesRes, leaguesRes, pagesRes] = await Promise.all([
        supabase.from("products").select("slug, images, name, created_at").eq("is_active", true),
        supabase.from("categories").select("slug, name"),
        supabase.from("leagues").select("slug, name").eq("is_active", true),
        supabase.from("static_pages").select("slug, title").eq("is_published", true),
      ]);

      const products = productsRes.data || [];
      const categories = categoriesRes.data || [];
      const leagues = leaguesRes.data || [];
      const pages = pagesRes.data || [];

      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
      xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

      // Static pages
      xml += `  <url><loc>${BASE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n`;
      xml += `  <url><loc>${BASE_URL}/shop</loc><changefreq>daily</changefreq><priority>0.9</priority></url>\n`;

      // Products with images
      products.forEach((p) => {
        xml += `  <url>\n    <loc>${BASE_URL}/product/${p.slug}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n`;
        const imgs = (p.images as string[]) || [];
        imgs.forEach((img) => {
          xml += `    <image:image>\n      <image:loc>${img}</image:loc>\n      <image:title>${p.name}</image:title>\n    </image:image>\n`;
        });
        xml += `  </url>\n`;
      });

      // Categories
      categories.forEach((c) => {
        xml += `  <url><loc>${BASE_URL}/category/${c.slug}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>\n`;
      });

      // Leagues
      leagues.forEach((l) => {
        xml += `  <url><loc>${BASE_URL}/league/${l.slug}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>\n`;
      });

      // Static pages
      pages.forEach((p) => {
        xml += `  <url><loc>${BASE_URL}/pages/${p.slug}</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>\n`;
      });

      xml += `</urlset>`;

      // Download
      const blob = new Blob([xml], { type: "application/xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sitemap.xml";
      a.click();
      URL.revokeObjectURL(url);
    };

    generate();
  }, []);

  return null;
};

export default SitemapGenerator;
