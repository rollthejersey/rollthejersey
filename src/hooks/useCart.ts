import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface CartItemWithProduct {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  product: {
    name: string;
    price: number;
    images: unknown[];
    slug: string;
  } | null;
  variant: {
    id: string;
    name: string;
    price: number | null;
  } | null;
  /** Price actually charged for this line item (variant price wins). */
  unit_price: number;
}

/** Mirrors the server-side create_order pricing rule. */
export const lineUnitPrice = (item: {
  product?: { price?: number | null } | null;
  variant?: { price?: number | null } | null;
}) => item.variant?.price ?? item.product?.price ?? 0;

export const useCart = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: cartItems = [] } = useQuery({
    queryKey: ["cart", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          "id, product_id, variant_id, quantity, product:products(name, price, images, slug), variant:product_variants(id, name, price)"
        )
        .eq("user_id", user!.id);
      if (error) throw error;
      return ((data ?? []) as unknown as CartItemWithProduct[]).map((i) => ({
        ...i,
        unit_price: lineUnitPrice(i),
      }));
    },
  });

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cartItems.reduce((sum, i) => sum + lineUnitPrice(i) * i.quantity, 0);

  const addToCart = useMutation({
    mutationFn: async ({ productId, variantId, quantity = 1 }: { productId: string; variantId?: string; quantity?: number }) => {
      if (!user) throw new Error("Must be logged in");
      const existing = cartItems.find((i) => i.product_id === productId && i.variant_id === (variantId ?? null));
      if (existing) {
        const { error } = await supabase.from("cart_items").update({ quantity: existing.quantity + quantity }).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("cart_items").insert({ user_id: user.id, product_id: productId, variant_id: variantId ?? null, quantity });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cart"] }),
  });

  const updateQuantity = async (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      await supabase.from("cart_items").delete().eq("id", itemId);
    } else {
      await supabase.from("cart_items").update({ quantity }).eq("id", itemId);
    }
    qc.invalidateQueries({ queryKey: ["cart"] });
  };

  const removeFromCart = async (itemId: string) => {
    await supabase.from("cart_items").delete().eq("id", itemId);
    qc.invalidateQueries({ queryKey: ["cart"] });
  };

  const clearCart = async () => {
    if (!user) return;
    await supabase.from("cart_items").delete().eq("user_id", user.id);
    qc.invalidateQueries({ queryKey: ["cart"] });
  };

  return { cartItems, cartCount, cartTotal, addToCart, updateQuantity, removeFromCart, clearCart };
};
