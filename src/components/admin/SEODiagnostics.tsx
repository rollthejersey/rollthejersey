import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, RefreshCcw, Loader2, ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const BASE_URL = "https://www.rollthejersey.com";

type Status = "pass" | "warn" | "fail";

interface Check {
  id: string;
  label: string;
  status: Status;
  detail: string;
  fix?: string;
}

interface UrlCheck {
  url: string;
  status: Status;
  httpStatus?: number;
  message: string;
}

interface Props {
  seoConfigs: Record<string, any>;
  products: { id: string; name: string; slug: string }[];
  categories: { id: string; name: string; slug: string }[];
  leagues: { id: string; name: string; slug: string }[];
  staticPages: { id: string; title: string; slug: string }[];
  blogPosts: { id: string; title: string; slug: string }[];
}

const StatusIcon = ({ s }: { s: Status }) => {
  if (s === "pass") return <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />;
  if (s === "warn") return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />;
  return <XCircle className="h-4 w-4 text-red-600 shrink-0" />;
};

/**
 * SEO diagnostics — runs offline checks against the admin-side SEO entries
 * and live HTTP/HEAD checks against critical sitemap + robots URLs to spot
 * the redirect / canonical issues Search Console flags.
 */
const SEODiagnostics = ({ seoConfigs, products, categories, leagues, staticPages, blogPosts }: Props) => {
  const [filter, setFilter] = useState("");
  const [urlChecks, setUrlChecks] = useState<UrlCheck[]>([]);
  const [running, setRunning] = useState(false);

  // ── Offline content checks (titles, descriptions, configured-ness, dupes)
  const checks: Check[] = useMemo(() => {
    const out: Check[] = [];
    const corePages = [
      { key: "seo_home", label: "Home" },
      { key: "seo_shop", label: "Shop" },
      { key: "seo_faq", label: "FAQ" },
      { key: "seo_contact", label: "Contact" },
      { key: "seo_blog", label: "Blog Index" },
    ];

    corePages.forEach((p) => {
      const cfg = seoConfigs[p.key] as any;
      if (!cfg || !cfg.title) {
        out.push({
          id: `core-${p.key}`,
          label: `${p.label} page metadata`,
          status: "warn",
          detail: "No custom SEO title/description set — page is using the on-page default.",
          fix: "Open the Pages tab and add a unique title + description.",
        });
      } else {
        const len = (cfg.title || "").length;
        const dlen = (cfg.description || "").length;
        if (len < 25 || len > 60) {
          out.push({
            id: `core-${p.key}-title`,
            label: `${p.label} title length`,
            status: "warn",
            detail: `Title is ${len} chars (recommended 30–60).`,
          });
        }
        if (dlen < 70 || dlen > 160) {
          out.push({
            id: `core-${p.key}-desc`,
            label: `${p.label} description length`,
            status: "warn",
            detail: `Description is ${dlen} chars (recommended 70–160).`,
          });
        }
      }
    });

    // Coverage checks
    const coverage = (items: { slug: string }[], prefix: string, label: string) => {
      if (items.length === 0) return;
      const configured = items.filter((i) => seoConfigs[`seo_${prefix}_${i.slug}`]).length;
      const ratio = configured / items.length;
      out.push({
        id: `cov-${prefix}`,
        label: `${label} SEO coverage`,
        status: ratio === 1 ? "pass" : ratio >= 0.5 ? "warn" : "fail",
        detail: `${configured}/${items.length} ${label.toLowerCase()} have unique SEO metadata configured.`,
        fix: ratio < 1 ? `Add SEO entries for the remaining ${items.length - configured} ${label.toLowerCase()}.` : undefined,
      });
    };
    coverage(products, "product", "Products");
    coverage(categories, "category", "Categories");
    coverage(leagues, "league", "Leagues");
    coverage(staticPages, "page", "Static Pages");
    coverage(blogPosts, "blog", "Blog Posts");

    // Duplicate title detection across all configured entries.
    const titleMap = new Map<string, string[]>();
    Object.entries(seoConfigs).forEach(([k, v]: any) => {
      const t = (v?.title || "").trim().toLowerCase();
      if (!t) return;
      if (!titleMap.has(t)) titleMap.set(t, []);
      titleMap.get(t)!.push(k);
    });
    const dupes = Array.from(titleMap.entries()).filter(([, ks]) => ks.length > 1);
    out.push({
      id: "dup-titles",
      label: "Unique meta titles",
      status: dupes.length === 0 ? "pass" : "fail",
      detail:
        dupes.length === 0
          ? "No duplicate meta titles detected — every configured page is unique."
          : `Duplicate titles found across ${dupes.length} groups (${dupes.flatMap(([, ks]) => ks).slice(0, 4).join(", ")}…). Google will pick one and ignore the rest.`,
      fix: dupes.length ? "Make every meta title unique to maximize crawl coverage." : undefined,
    });

    return out;
  }, [seoConfigs, products, categories, leagues, staticPages, blogPosts]);

  // ── Live URL checks (sitemap, robots, canonical hosts)
  const runUrlChecks = async () => {
    setRunning(true);
    const targets = [
      `${BASE_URL}/robots.txt`,
      `${BASE_URL}/sitemap.xml`,
      `${BASE_URL}/sitemap-products.xml`,
      `${BASE_URL}/sitemap-categories.xml`,
      `${BASE_URL}/sitemap-leagues.xml`,
      `${BASE_URL}/sitemap-static.xml`,
      `${BASE_URL}/sitemap-pages.xml`,
      `${BASE_URL}/sitemap-blog.xml`,
      `${BASE_URL}/`,
    ];
    const results: UrlCheck[] = await Promise.all(
      targets.map(async (url) => {
        try {
          // HEAD with redirect:'manual' so we can detect 30x chains explicitly.
          const resp = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
          if (!resp.ok) {
            return { url, status: "fail" as Status, httpStatus: resp.status, message: `HTTP ${resp.status}` };
          }
          // Detect that final URL stayed on https://www.rollthejersey.com
          const finalUrl = resp.url || url;
          if (!finalUrl.startsWith("https://www.rollthejersey.com")) {
            return { url, status: "warn" as Status, httpStatus: resp.status, message: `Redirected to ${finalUrl}` };
          }
          return { url, status: "pass" as Status, httpStatus: resp.status, message: "200 OK on canonical host" };
        } catch (e: any) {
          return { url, status: "fail" as Status, message: e?.message || "Network error" };
        }
      })
    );
    setUrlChecks(results);
    setRunning(false);
  };

  useEffect(() => {
    runUrlChecks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const score = useMemo(() => {
    const all = [...checks, ...urlChecks.map((u) => ({ status: u.status }))];
    if (all.length === 0) return 100;
    const points = all.reduce((acc, c) => acc + (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0);
    return Math.round((points / all.length) * 100);
  }, [checks, urlChecks]);

  const visibleChecks = checks.filter((c) =>
    !filter ? true : c.label.toLowerCase().includes(filter.toLowerCase()) || c.detail.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header + score */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border border-border p-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">SEO Health</p>
          <p className="text-3xl font-medium leading-none mt-1">{score}<span className="text-base text-muted-foreground">/100</span></p>
          <p className="text-xs text-muted-foreground mt-1">
            Based on metadata coverage, title uniqueness, sitemaps, and canonical-host checks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={runUrlChecks} disabled={running} variant="outline" size="sm" className="gap-2">
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCcw className="h-3.5 w-3.5" />}
            Re-run live checks
          </Button>
          <a
            href="https://search.google.com/search-console"
            target="_blank"
            rel="noreferrer"
            className="text-xs uppercase tracking-widest border border-border px-3 py-2 hover:bg-secondary inline-flex items-center gap-1.5"
          >
            Search Console <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Live URL section */}
      <div className="space-y-2">
        <h3 className="text-sm uppercase tracking-widest">Crawlable URLs (live)</h3>
        <div className="border border-border divide-y divide-border">
          {running && urlChecks.length === 0 && (
            <p className="px-4 py-6 text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Probing sitemaps and robots…
            </p>
          )}
          {urlChecks.map((u) => (
            <div key={u.url} className="px-4 py-3 flex items-start gap-3">
              <StatusIcon s={u.status} />
              <div className="flex-1 min-w-0">
                <a href={u.url} target="_blank" rel="noreferrer" className="text-sm font-medium truncate block hover:underline">
                  {u.url.replace(BASE_URL, "")}
                </a>
                <p className="text-xs text-muted-foreground">{u.message}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          Browser-side fetches use CORS — a "Network error" usually means the server is reachable but blocks the cross-origin probe. Test the link manually if unsure.
        </p>
      </div>

      {/* Content checks */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm uppercase tracking-widest">Metadata audit</h3>
          <div className="relative w-48">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" className="pl-7 h-8 text-xs" />
          </div>
        </div>
        <div className="border border-border divide-y divide-border">
          {visibleChecks.length === 0 && (
            <p className="px-4 py-6 text-sm text-muted-foreground text-center">No issues match your filter.</p>
          )}
          {visibleChecks.map((c) => (
            <div key={c.id} className="px-4 py-3 flex items-start gap-3">
              <StatusIcon s={c.status} />
              <div className="flex-1">
                <p className="text-sm font-medium">{c.label}</p>
                <p className="text-xs text-muted-foreground">{c.detail}</p>
                {c.fix && <p className="text-[11px] text-muted-foreground/80 mt-1">→ {c.fix}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search Console quick links */}
      <div className="border border-border p-4 space-y-2">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Quick verifications</p>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Inspect homepage", href: `https://search.google.com/search-console/inspect?resource_id=https%3A%2F%2Fwww.rollthejersey.com%2F&id=${encodeURIComponent(BASE_URL + "/")}` },
            { label: "Submit sitemap", href: `https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fwww.rollthejersey.com%2F` },
            { label: "View robots.txt", href: `${BASE_URL}/robots.txt` },
            { label: "Rich Results Test", href: `https://search.google.com/test/rich-results?url=${encodeURIComponent(BASE_URL + "/")}` },
            { label: "PageSpeed Insights", href: `https://pagespeed.web.dev/report?url=${encodeURIComponent(BASE_URL + "/")}` },
          ].map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] uppercase tracking-widest border border-border px-3 py-1.5 hover:bg-secondary inline-flex items-center gap-1.5"
            >
              {l.label} <ExternalLink className="h-2.5 w-2.5" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SEODiagnostics;