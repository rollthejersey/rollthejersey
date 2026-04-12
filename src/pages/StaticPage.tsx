import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";

const StaticPage = () => {
  const { slug } = useParams<{ slug: string }>();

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
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
            <p className="text-muted-foreground">The page you're looking for doesn't exist.</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto px-4 py-12">
        {page.image_url && (
          <img src={page.image_url} alt={page.title} className="w-full h-64 object-cover mb-8" />
        )}
        <h1 className="text-3xl font-bold mb-6">{page.title}</h1>
        
        {page.content && (
          <div className="prose prose-sm max-w-none mb-8 whitespace-pre-wrap text-muted-foreground">
            {page.content}
          </div>
        )}

        {page.map_embed_url && (
          <div className="mt-8">
            <iframe
              src={page.map_embed_url}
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
