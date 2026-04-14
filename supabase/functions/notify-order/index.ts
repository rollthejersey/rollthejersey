const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!TELEGRAM_BOT_TOKEN) throw new Error("TELEGRAM_BOT_TOKEN not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    const { order_id } = body;
    if (!order_id) {
      return new Response(JSON.stringify({ error: "order_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch order with items
    const { data: order, error: oErr } = await supabase
      .from("orders")
      .select("*, order_items(*, product:products(name, price, images))")
      .eq("id", order_id)
      .single();
    if (oErr || !order) throw new Error(oErr?.message || "Order not found");

    // Fetch user profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", order.user_id)
      .single();

    // Fetch user email from auth
    const { data: authUser } = await supabase.auth.admin.getUserById(order.user_id);
    const email = authUser?.user?.email || "N/A";

    // Fetch variant names
    const variantIds = order.order_items
      ?.map((i: any) => i.variant_id)
      .filter(Boolean);
    let variantMap: Record<string, string> = {};
    if (variantIds?.length) {
      const { data: variants } = await supabase
        .from("product_variants")
        .select("id, name")
        .in("id", variantIds);
      variants?.forEach((v: any) => {
        variantMap[v.id] = v.name;
      });
    }

    // Build message
    const addr = order.shipping_address || {};
    const items = order.order_items
      ?.map((i: any) => {
        const variant = i.variant_id ? ` (${variantMap[i.variant_id] || "variant"})` : "";
        return `  • ${i.product?.name || "Product"}${variant} × ${i.quantity} — ৳${i.unit_price}`;
      })
      .join("\n");

    const message =
      `🛒 *New Order!*\n\n` +
      `*Order ID:* \`${order.id.slice(0, 8)}\`\n` +
      `*Total:* ৳${order.total}\n` +
      `*Status:* ${order.status}\n\n` +
      `👤 *Customer:*\n` +
      `  Name: ${profile?.full_name || "N/A"}\n` +
      `  Email: ${email}\n` +
      `  Phone: ${profile?.phone || "N/A"}\n\n` +
      `📦 *Items:*\n${items}\n\n` +
      `📍 *Address:*\n` +
      `  ${addr.line1 || ""}${addr.line2 ? ", " + addr.line2 : ""}\n` +
      `  ${addr.city || ""} ${addr.postal_code || ""}\n` +
      `  ${addr.country || ""}`;

    // Get active chat IDs
    const { data: chatIds } = await supabase
      .from("telegram_chat_ids")
      .select("chat_id")
      .eq("is_active", true);

    if (!chatIds || chatIds.length === 0) {
      return new Response(JSON.stringify({ ok: true, sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Send to all chat IDs
    const results = await Promise.allSettled(
      chatIds.map(async (row: any) => {
        const res = await fetch(
          `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: row.chat_id,
              text: message,
              parse_mode: "Markdown",
            }),
          }
        );
        const data = await res.json();
        if (!data.ok) throw new Error(data.description);
        return data;
      })
    );

    const sent = results.filter((r) => r.status === "fulfilled").length;

    return new Response(JSON.stringify({ ok: true, sent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("notify-order error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
