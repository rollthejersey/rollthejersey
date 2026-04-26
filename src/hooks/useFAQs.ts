import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  scope: string;
  category_slug: string | null;
  sort_order: number;
  is_active: boolean;
}

/**
 * Fetch FAQs by scope. For category pages, pass scope="category" and the category slug.
 * Returns FAQs scoped to the page plus any "global" FAQs.
 */
export const useFAQs = (scope: "home" | "category" | "all", categorySlug?: string) => {
  return useQuery({
    queryKey: ["faqs", scope, categorySlug ?? null],
    queryFn: async (): Promise<FAQ[]> => {
      let query = supabase
        .from("faqs")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (scope === "all") {
        // No additional filter — return all active FAQs
      } else if (scope === "home") {
        query = query.in("scope", ["home", "global"]);
      } else if (scope === "category" && categorySlug) {
        query = query.or(
          `scope.eq.global,and(scope.eq.category,category_slug.eq.${categorySlug})`
        );
      } else {
        return [];
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data as FAQ[]) ?? [];
    },
  });
};

/** Build FAQPage JSON-LD from a list of FAQs. Returns null if empty. */
export const buildFAQJsonLd = (faqs: FAQ[]) => {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
};