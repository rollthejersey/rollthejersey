import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: seo } = useSEOConfig("blog", slug);
  const { data: post, isLoading } = useQuery({
    queryKey: ["blog-post-public", slug],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  if (isLoading) {
    return <div className="container mx-auto px-4 py-16 text-sm text-muted-foreground">Loading…</div>;
  }

  if (!post) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <SEOHead title="Blog Post Not Found" description="This blog post does not exist." noindex />
        <h1 className="text-2xl uppercase mb-3">Blog Post Not Found</h1>
        <Link to="/blog" className="text-sm underline">Back to Blog</Link>
      </div>
    );
  }

  const description = (seo?.description || post.excerpt || post.content || post.title).toString().slice(0, 160);
  const postUrl = `${BASE_URL}/blog/${post.slug}`;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
        { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${BASE_URL}/blog` },
        { "@type": "ListItem", "position": 3, "name": post.title, "item": postUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": seo?.title || post.title,
      "description": description,
      "image": seo?.ogImage || post.image_url || undefined,
      "datePublished": post.created_at,
      "dateModified": post.updated_at,
      "mainEntityOfPage": postUrl,
      "author": { "@type": "Organization", "name": "Roll The Jersey" },
      "publisher": { "@type": "Organization", "name": "Roll The Jersey", "url": BASE_URL },
    },
  ];

  return (
    <article className="max-w-4xl mx-auto px-4 py-10 md:py-14 animate-fade-in">
      <SEOHead
        title={seo?.title || post.title}
        description={description}
        image={seo?.ogImage || post.image_url || undefined}
        imageAlt={post.title}
        url={seo?.canonicalUrl || `/blog/${post.slug}`}
        type="article"
        publishedTime={post.created_at}
        modifiedTime={post.updated_at}
        author="Roll The Jersey"
        jsonLd={ld}
      />
      <p className="text-muted-foreground uppercase tracking-widest mb-3 text-xs font-normal">Home / Blog</p>
      <h1 className="text-[clamp(1.6rem,4vw,3rem)] uppercase mb-4">{post.title}</h1>
      <p className="text-xs uppercase tracking-widest text-muted-foreground mb-8">
        {new Date(post.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
      </p>
      {post.image_url && <img src={post.image_url} alt={post.title} className="w-full h-auto object-contain mb-8" />}
      {post.excerpt && <p className="text-lg text-muted-foreground mb-6">{post.excerpt}</p>}
      <div className="prose prose-sm max-w-none whitespace-pre-wrap text-foreground">{post.content}</div>
    </article>
  );
};

export default BlogPost;
