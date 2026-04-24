import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string | null;
  brand: string | null;
  price: number;
  compare_price: number | null;
  stock: number;
  is_active: boolean;
  images: string[];
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  parent_id: string | null;
  sort_order?: number;
  show_on_landing?: boolean;
}

export const useProducts = (categorySlug?: string) => {
  return useQuery({
    queryKey: ["products", categorySlug],
    queryFn: async () => {
      let query = supabase.from("products").select("*, category:categories(name, slug)").eq("is_active", true);
      if (categorySlug) {
        const { data: cat } = await supabase.from("categories").select("id").eq("slug", categorySlug).single();
        if (cat) {
          // Include descendant categories so parent category pages show all child products
          const { data: children } = await supabase
            .from("categories")
            .select("id")
            .eq("parent_id", cat.id);
          const ids = [cat.id, ...((children ?? []).map((c) => c.id))];
          query = query.in("category_id", ids);
        }
      }
      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as (Product & { category: { name: string; slug: string } | null })[];
    },
  });
};

export const useProduct = (slug: string) => {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, category:categories(name, slug), variants:product_variants(*)")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as Product & { category: { name: string; slug: string } | null; variants: any[] };
    },
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });
};
