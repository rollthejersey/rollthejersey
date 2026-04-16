import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useOrders = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*, product:products(name, slug, images))")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const createOrder = useMutation({
    mutationFn: async ({ shippingAddress, items, paymentMethod }: {
      shippingAddress: Record<string, string>;
      items: { product_id: string; variant_id?: string | null; quantity: number }[];
      paymentMethod?: string;
    }) => {
      if (!user) throw new Error("Must be logged in");

      // Use server-side RPC that validates prices from the database
      const { data, error } = await supabase.rpc("create_order", {
        _items: items.map(i => ({
          product_id: i.product_id,
          variant_id: i.variant_id || null,
          quantity: i.quantity,
        })),
        _shipping_address: shippingAddress,
        _payment_method: paymentMethod || "cod",
      });

      if (error) throw error;
      return data as { order_id: string; total: number; subtotal: number; shipping: number };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  return { orders, isLoading, createOrder };
};
