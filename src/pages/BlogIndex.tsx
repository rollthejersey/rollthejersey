import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

const BlogIndex = () => {
  const { data: seo } = useSEOConfig("blog");
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["blog-posts-public"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("blog_posts")
        .select("title, slug, excerpt, image_url, created_at, updated_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
        { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${BASE_URL}/blog` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "name": "Roll The Jersey Blog",
      "url": `${BASE_URL}/blog`,
      "isPartOf": { "@id": `${BASE_URL}/#website` },
    },
  ];

  return (
    <div className="container mx-auto px-4 py-10 md:py-14 animate-fade-in">
      <SEOHead
        title={seo?.title || "Blog"}
        description={seo?.description || "Read jersey guides, kit news, sizing tips, and sportswear stories from Roll The Jersey."}
        image={seo?.ogImage || undefined}
        imageAlt="Roll The Jersey blog"
        url={seo?.canonicalUrl || "/blog"}
        jsonLd={ld}
      />
      <p className="text-muted-foreground uppercase tracking-widest mb-2 text-xs font-normal">Home / Blog</p>
      <h1 className="text-[clamp(1.6rem,4vw,3rem)] mb-8 uppercase">Blog</h1>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-64 bg-secondary animate-pulse" />)}
        </div>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No blog posts published yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post: any) => (
            <Link key={post.slug} to={`/blog/${post.slug}`} className="group border border-border block hover:bg-secondary/40 transition-colors">
              {post.image_url && <img src={post.image_url} alt={post.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />}
              <div className="p-4">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                  {new Date(post.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
                <h2 className="text-lg uppercase group-hover:underline">{post.title}</h2>
                {post.excerpt && <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{post.excerpt}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default BlogIndex;
