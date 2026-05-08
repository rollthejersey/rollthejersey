const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Escape user-controlled strings so Telegram's HTML parse_mode cannot be
// abused to inject clickable phishing links via customer name/address fields.
function escHtml(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!
  ));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Auth check: require a valid JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify the caller's JWT using the anon client
    const anonClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claimsData, error: claimsErr } = await anonClient.auth.getUser();
    if (claimsErr || !claimsData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!TELEGRAM_BOT_TOKEN) throw new Error("TELEGRAM_BOT_TOKEN not configured");

    const supabase = createClient(supabaseUrl, supabaseKey);
    const callerId = claimsData.user.id;
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", callerId)
      .eq("role", "admin")
      .maybeSingle();
    const isAdmin = !!roleRow;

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

    // Authorize: caller must own the order OR be an admin. Without this
    // check, any signed-in user could spam admin Telegram for any order id.
    if (!isAdmin && order.user_id !== callerId) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch user profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", order.user_id)
      .single();

    // Fetch user email from auth
    const { data: authUser } = await supabase.auth.admin.getUserById(order.user_id);
    const email = authUser?.user?.email || "N/A";

    // Fetch variant info
    const variantIds = order.order_items
      ?.map((i: any) => i.variant_id)
      .filter(Boolean);
    let variantMap: Record<string, any> = {};
    if (variantIds?.length) {
      const { data: variants } = await supabase
        .from("product_variants")
        .select("id, name, options")
        .in("id", variantIds);
      variants?.forEach((v: any) => {
        variantMap[v.id] = v;
      });
    }

    // Use shipping_address fields (now includes name/email/phone from checkout)
    const addr = order.shipping_address || {};
    const customerName = addr.full_name || profile?.full_name || "N/A";
    const customerEmail = addr.email || email;
    const customerPhone = addr.phone || profile?.phone || "N/A";
    const addressStr = [addr.line1, addr.line2, addr.city, addr.division, addr.postal_code, addr.country]
      .filter(Boolean)
      .join(", ");

    // Build items text
    const subtotal = order.order_items?.reduce((s: number, i: any) => s + (i.unit_price * i.quantity), 0) ?? 0;
    const shipping = order.total - subtotal;

    const items = order.order_items
      ?.map((i: any) => {
        const variant = i.variant_id ? variantMap[i.variant_id] : null;
        const variantInfo = variant
          ? ` (${escHtml(variant.name)}${variant.options ? ", " + Object.entries(variant.options).map(([k, v]) => `${escHtml(k)}: ${escHtml(v)}`).join(", ") : ""})`
          : "";
        return `• ${escHtml(i.product?.name || "Product")}${variantInfo} × ${i.quantity} — ৳${i.unit_price}`;
      })
      .join("\n") || "No items";

    const shortId = order.id.slice(0, 8).toUpperCase();

    const message =
      `🟡 Order RTJ-${shortId} — ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}\n\n` +
      `👤 Customer\n` +
      `Name: ${escHtml(customerName)}\n` +
      `Email: ${escHtml(customerEmail)}\n` +
      `Phone: ${escHtml(customerPhone)}\n` +
      `Address: ${escHtml(addressStr)}\n\n` +
      `🛍 Items\n${items}\n\n` +
      `💰 Summary\n` +
      `Subtotal: ৳${subtotal.toLocaleString()}\n` +
      `Shipping: ৳${shipping.toLocaleString()}\n` +
      `Total: ৳${order.total.toLocaleString()}\n\n` +
      `🏪 Shop\nRoll The Jersey\nrollthejersey.com`;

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

    // Try to send profile pic as sticker if available
    const avatarUrl = profile?.avatar_url;

    // Collect product image URLs (first image of each item) for a quick preview
    const productImages: string[] = [];
    for (const it of (order.order_items ?? [])) {
      const imgs = it?.product?.images;
      const first = Array.isArray(imgs) && imgs.length > 0 ? imgs[0] : null;
      if (first && typeof first === "string") productImages.push(first);
    }

    const results = await Promise.allSettled(
      chatIds.map(async (row: any) => {
        // Send avatar as sticker (small format) if available
        if (avatarUrl) {
          try {
            await fetch(
              `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendSticker`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  chat_id: row.chat_id,
                  sticker: avatarUrl,
                }),
              }
            );
          } catch (_) {
            // If sticker fails, try as photo thumbnail
            try {
              await fetch(
                `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    chat_id: row.chat_id,
                    photo: avatarUrl,
                    caption: `Customer: ${customerName}`,
                  }),
                }
              );
            } catch (_) { /* skip */ }
          }
        }

        // Send product preview (album of up to 10 images, or single photo)
        if (productImages.length > 0) {
          try {
            if (productImages.length === 1) {
              await fetch(
                `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    chat_id: row.chat_id,
                    photo: productImages[0],
                  }),
                }
              );
            } else {
              await fetch(
                `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMediaGroup`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    chat_id: row.chat_id,
                    media: productImages.slice(0, 10).map((u) => ({ type: "photo", media: u })),
                  }),
                }
              );
            }
          } catch (_) { /* skip */ }
        }

        // Send order details message
        const res = await fetch(
          `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: row.chat_id,
              text: message,
              parse_mode: "HTML",
              reply_markup: {
                inline_keyboard: [
                  [
                    { text: "✅ Confirm Order", callback_data: `confirm:${order.id}` },
                    { text: "❌ Cancel Order", callback_data: `cancel:${order.id}` },
                  ],
                ],
              },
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
