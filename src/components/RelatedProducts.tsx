import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ProductSection from "@/components/landing/ProductSection";

interface RelatedProductsProps {
  categoryId: string | null;
  excludeId: string;
  categoryName?: string;
}

const RelatedProducts = ({ categoryId, excludeId, categoryName }: RelatedProductsProps) => {
  const { data: products = [] } = useQuery({
    queryKey: ["related-products", categoryId, excludeId],
    enabled: !!categoryId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, slug, brand, price, compare_price, images, stock")
        .eq("is_active", true)
        .eq("category_id", categoryId!)
        .neq("id", excludeId)
        .limit(12);
      if (error) throw error;
      return (data ?? []).map((p) => ({
        ...p,
        images: (p.images as unknown as string[]) ?? [],
      }));
    },
  });

  if (!categoryId || products.length === 0) return null;

  return (
    <ProductSection
      title={categoryName ? `More from ${categoryName}` : "You may also like"}
      products={products as any}
    />
  );
};

export default RelatedProducts;
