import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useWishlist = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: wishlistItems = [] } = useQuery({
    queryKey: ["wishlist", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wishlists")
        .select("id, product_id, product:products(id, name, slug, price, compare_price, images, brand)")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data ?? [];
    },
  });

  const toggleWishlist = useMutation({
    mutationFn: async (productId: string) => {
      if (!user) throw new Error("Must be logged in");
      const existing = wishlistItems.find((i) => i.product_id === productId);
      if (existing) {
        await supabase.from("wishlists").delete().eq("id", existing.id);
      } else {
        await supabase.from("wishlists").insert({ user_id: user.id, product_id: productId });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wishlist"] }),
  });

  const isInWishlist = (productId: string) => wishlistItems.some((i) => i.product_id === productId);

  return { wishlistItems, toggleWishlist, isInWishlist };
};
