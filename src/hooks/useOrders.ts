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
    mutationFn: async ({ total, shippingAddress, items }: {
      total: number;
      shippingAddress: Record<string, string>;
      items: { product_id: string; variant_id?: string; quantity: number; unit_price: number }[];
    }) => {
      if (!user) throw new Error("Must be logged in");
      const { data: order, error: oErr } = await supabase
        .from("orders")
        .insert({ user_id: user.id, total, shipping_address: shippingAddress })
        .select()
        .single();
      if (oErr) throw oErr;

      const orderItems = items.map((i) => ({ order_id: order.id, ...i }));
      const { error: iErr } = await supabase.from("order_items").insert(orderItems);
      if (iErr) throw iErr;

      return order;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });

  return { orders, isLoading, createOrder };
};
