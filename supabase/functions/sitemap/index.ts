import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600, s-maxage=3600",
  "Access-Control-Allow-Origin": "*",
};

const BASE_URL = "https://rollthejersey.lovable.app";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const [productsRes, categoriesRes, leaguesRes, pagesRes] = await Promise.all([
    supabase.from("products").select("slug, images, name, updated_at:created_at").eq("is_active", true),
    supabase.from("categories").select("slug, name"),
    supabase.from("leagues").select("slug, name").eq("is_active", true),
    supabase.from("static_pages").select("slug, title").eq("is_published", true),
  ]);

  const products = productsRes.data || [];
  const categories = categoriesRes.data || [];
  const leagues = leaguesRes.data || [];
  const pages = pagesRes.data || [];

  const today = new Date().toISOString().split("T")[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

  // Homepage
  xml += `  <url>\n    <loc>${BASE_URL}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;

  // Shop
  xml += `  <url>\n    <loc>${BASE_URL}/shop</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>\n`;

  // Products with images
  for (const p of products) {
    xml += `  <url>\n    <loc>${BASE_URL}/product/${encodeURIComponent(p.slug)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n`;
    const imgs = (p.images as string[]) || [];
    for (const img of imgs) {
      xml += `    <image:image>\n      <image:loc>${img}</image:loc>\n      <image:title>${escapeXml(p.name)}</image:title>\n    </image:image>\n`;
    }
    xml += `  </url>\n`;
  }

  // Categories
  for (const c of categories) {
    xml += `  <url>\n    <loc>${BASE_URL}/category/${encodeURIComponent(c.slug)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
  }

  // Leagues
  for (const l of leagues) {
    xml += `  <url>\n    <loc>${BASE_URL}/league/${encodeURIComponent(l.slug)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
  }

  // Static pages
  for (const p of pages) {
    xml += `  <url>\n    <loc>${BASE_URL}/pages/${encodeURIComponent(p.slug)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>\n`;
  }

  xml += `</urlset>`;

  return new Response(xml, { headers: corsHeaders });
});

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
