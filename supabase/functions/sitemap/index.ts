// Sitemap router.
//
// Serves either the sitemap index (default) or one specific child sitemap
// based on the `type` query param. This lets Google crawl them in parallel
// and isolates large sections (products) from smaller ones (pages).
//
// Endpoints (all under /functions/v1/sitemap):
//   /                      → sitemap index (lists all child sitemaps)
//   /?type=static          → static homepage / shop / auth-free routes
//   /?type=products        → product pages (with image entries)
//   /?type=categories      → category pages
//   /?type=leagues         → league pages
//   /?type=pages           → CMS static pages

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const xmlHeaders = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600, s-maxage=3600",
  "Access-Control-Allow-Origin": "*",
};

const BASE_URL = "https://www.rollthejersey.com";
const FN_BASE = "https://efubffrsnjeiqttqxlfd.supabase.co/functions/v1/sitemap";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function urlsetWrap(inner: string, withImages = false): string {
  const ns = withImages
    ? `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`
    : `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${ns}>\n${inner}</urlset>`;
}

function urlEntry(loc: string, lastmod: string, changefreq: string, priority: string, extra = ""): string {
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n${extra}  </url>\n`;
}

function toLastmod(value?: string | null, fallback?: string): string {
  if (!value) return fallback || new Date().toISOString().split("T")[0];
  return new Date(value).toISOString().split("T")[0];
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const today = new Date().toISOString().split("T")[0];

  // ── Sitemap index ──
  if (!type) {
    const types = ["static", "products", "categories", "leagues", "pages", "blog"];
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    for (const t of types) {
      xml += `  <sitemap>\n    <loc>${BASE_URL}/sitemap-${t}.xml</loc>\n    <lastmod>${today}</lastmod>\n  </sitemap>\n`;
    }
    xml += `</sitemapindex>`;
    return new Response(xml, { headers: xmlHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // ── Static routes (homepage, shop) ──
  if (type === "static") {
    let inner = "";
    inner += urlEntry(`${BASE_URL}/`, today, "daily", "1.0");
    inner += urlEntry(`${BASE_URL}/shop`, today, "daily", "0.9");
    inner += urlEntry(`${BASE_URL}/faq`, today, "monthly", "0.5");
    inner += urlEntry(`${BASE_URL}/contact`, today, "monthly", "0.5");
    inner += urlEntry(`${BASE_URL}/blog`, today, "weekly", "0.6");
    return new Response(urlsetWrap(inner), { headers: xmlHeaders });
  }

  // ── Products (with images) ──
  if (type === "products") {
    const { data } = await supabase
      .from("products")
      .select("slug, images, name, created_at")
      .eq("is_active", true);
    const products = data || [];
    let inner = "";
    for (const p of products) {
      const imgs = (p.images as string[]) || [];
      let imgXml = "";
      for (const img of imgs) {
        imgXml += `    <image:image>\n      <image:loc>${escapeXml(img)}</image:loc>\n      <image:title>${escapeXml(p.name)}</image:title>\n    </image:image>\n`;
      }
      inner += urlEntry(`${BASE_URL}/product/${encodeURIComponent(p.slug)}`, toLastmod(p.created_at, today), "daily", "0.9", imgXml);
    }
    return new Response(urlsetWrap(inner, true), { headers: xmlHeaders });
  }

  // ── Categories ──
  if (type === "categories") {
    const { data } = await supabase.from("categories").select("slug, created_at");
    const categories = data || [];
    let inner = "";
    for (const c of categories) {
      inner += urlEntry(`${BASE_URL}/category/${encodeURIComponent(c.slug)}`, toLastmod(c.created_at, today), "weekly", "0.7");
    }
    return new Response(urlsetWrap(inner), { headers: xmlHeaders });
  }

  // ── Leagues ──
  if (type === "leagues") {
    const { data } = await supabase.from("leagues").select("slug, created_at").eq("is_active", true);
    const leagues = data || [];
    let inner = "";
    for (const l of leagues) {
      inner += urlEntry(`${BASE_URL}/league/${encodeURIComponent(l.slug)}`, toLastmod(l.created_at, today), "weekly", "0.6");
    }
    return new Response(urlsetWrap(inner), { headers: xmlHeaders });
  }

  // ── CMS static pages ──
  if (type === "pages") {
    const { data } = await supabase.from("static_pages").select("slug, updated_at").eq("is_published", true);
    const pages = data || [];
    let inner = "";
    for (const p of pages) {
      inner += urlEntry(`${BASE_URL}/pages/${encodeURIComponent(p.slug)}`, toLastmod(p.updated_at, today), "monthly", "0.5");
    }
    return new Response(urlsetWrap(inner), { headers: xmlHeaders });
  }

  // ── Blog posts ──
  if (type === "blog") {
    const { data } = await supabase
      .from("blog_posts")
      .select("slug, is_published, updated_at")
      .eq("is_published", true);
    const posts = data || [];
    let inner = "";
    // Always include the blog index so the sitemap is never empty
    // (Google rejects <urlset> with zero <url> entries).
    inner += urlEntry(`${BASE_URL}/blog`, today, "weekly", "0.6");
    for (const p of posts) {
      inner += urlEntry(`${BASE_URL}/blog/${encodeURIComponent(p.slug)}`, toLastmod(p.updated_at, today), "weekly", "0.6");
    }
    return new Response(urlsetWrap(inner), { headers: xmlHeaders });
  }

  return new Response("Unknown sitemap type", { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
});
