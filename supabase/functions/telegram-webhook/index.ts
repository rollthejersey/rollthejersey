// Telegram webhook handler — handles inline button callbacks (e.g. "Confirm Order")
// from order notifications sent by the notify-order function.
//
// One-time setup: point Telegram's webhook to this function URL via
//   https://api.telegram.org/bot<TOKEN>/setWebhook?url=<this-function-url>&secret_token=<TELEGRAM_WEBHOOK_SECRET>

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-telegram-bot-api-secret-token",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!TELEGRAM_BOT_TOKEN) throw new Error("TELEGRAM_BOT_TOKEN not configured");

    // MANDATORY shared secret — without it, anyone could POST fake callback
    // payloads to confirm/cancel orders. If the env var is missing we refuse
    // to process the request rather than silently accepting it.
    const expectedSecret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
    if (!expectedSecret) {
      return new Response(JSON.stringify({ error: "TELEGRAM_WEBHOOK_SECRET not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (req.headers.get("x-telegram-bot-api-secret-token") !== expectedSecret) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const update = await req.json();
    const cb = update?.callback_query;
    if (!cb) {
      // Ignore non-callback updates (messages, etc.)
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const chatId = String(cb.message?.chat?.id ?? "");
    const messageId = cb.message?.message_id;
    const data: string = cb.data || "";
    const callbackId = cb.id;

    // Authorize: chat_id must be in active telegram_chat_ids
    const { data: chatRow } = await supabase
      .from("telegram_chat_ids")
      .select("id, is_active")
      .eq("chat_id", chatId)
      .eq("is_active", true)
      .maybeSingle();

    if (!chatRow) {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: callbackId, text: "Not authorized.", show_alert: true }),
      });
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (data.startsWith("confirm:")) {
      const orderId = data.slice("confirm:".length);

      // Load order
      const { data: order, error: oErr } = await supabase
        .from("orders")
        .select("*, order_items(*, product:products(name, price, images, slug))")
        .eq("id", orderId)
        .maybeSingle();

      if (oErr || !order) {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callback_query_id: callbackId, text: "Order not found.", show_alert: true }),
        });
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (order.status === "confirmed" || order.status === "shipped" || order.status === "delivered") {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callback_query_id: callbackId, text: `Already ${order.status}.`, show_alert: false }),
        });
        // Remove the button so it can't be pressed again
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/editMessageReplyMarkup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
        });
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Update status to confirmed
      await supabase.from("orders").update({ status: "confirmed" }).eq("id", orderId);

      // Build receipt items for status email
      const variantIds = (order.order_items ?? [])
        .map((i: any) => i.variant_id)
        .filter(Boolean);
      let variantMap: Record<string, any> = {};
      if (variantIds.length) {
        const { data: variants } = await supabase
          .from("product_variants")
          .select("id, name, options")
          .in("id", variantIds);
        (variants ?? []).forEach((v: any) => { variantMap[v.id] = v; });
      }
      const items = (order.order_items ?? []).map((i: any) => {
        const v = i.variant_id ? variantMap[i.variant_id] : null;
        return {
          name: i.product?.name ?? "Item",
          size: v?.name ?? null,
          variant_options: v?.options ?? null,
          quantity: i.quantity,
          unit_price: i.unit_price ?? i.product?.price ?? 0,
          slug: i.product?.slug ?? null,
          images: i.product?.images ?? [],
        };
      });
      const subtotal = items.reduce((s: number, i: any) => s + (i.unit_price || 0) * (i.quantity || 1), 0);
      const shipping = Math.max(0, (order.total ?? subtotal) - subtotal);

      const addr = (order.shipping_address ?? {}) as any;
      const customerEmail = addr.email;
      const customerName = addr.full_name || "";

      // Send confirmation status email to customer (uses send-email which has verify_jwt=false)
      if (customerEmail) {
        try {
          await supabase.functions.invoke("send-email", {
            headers: { "x-internal-secret": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")! },
            body: {
              template: "order-status",
              to: customerEmail,
              data: {
                customerName,
                orderId,
                status: "confirmed",
                items,
                subtotal,
                shipping,
                total: order.total,
              },
            },
          });
        } catch (e) { console.error("send-email failed:", e); }
      }

      // Edit the original Telegram message: remove button + append confirmation note
      const confirmedBy = chatRow ? "" : "";
      const newText = (cb.message?.text || "")
        .replace(/^🟡/, "🟢")
        + `\n\n✅ Confirmed via Telegram at ${new Date().toLocaleString("en-GB", { hour12: false })}`;

      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/editMessageText`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          text: newText,
          parse_mode: "HTML",
        }),
      });

      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: callbackId, text: "Order confirmed ✅" }),
      });

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Unknown callback action
    if (data.startsWith("cancel:")) {
      const orderId = data.slice("cancel:".length);

      const { data: order } = await supabase
        .from("orders")
        .select("*, order_items(*, product:products(name, price, images, slug))")
        .eq("id", orderId)
        .maybeSingle();

      if (!order) {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callback_query_id: callbackId, text: "Order not found.", show_alert: true }),
        });
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (order.status === "cancelled" || order.status === "shipped" || order.status === "delivered") {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callback_query_id: callbackId, text: `Already ${order.status}.`, show_alert: false }),
        });
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/editMessageReplyMarkup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
        });
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("orders").update({ status: "cancelled" }).eq("id", orderId);

      // Build items for status email
      const variantIds = (order.order_items ?? []).map((i: any) => i.variant_id).filter(Boolean);
      let variantMap: Record<string, any> = {};
      if (variantIds.length) {
        const { data: variants } = await supabase
          .from("product_variants")
          .select("id, name, options")
          .in("id", variantIds);
        (variants ?? []).forEach((v: any) => { variantMap[v.id] = v; });
      }
      const items = (order.order_items ?? []).map((i: any) => {
        const v = i.variant_id ? variantMap[i.variant_id] : null;
        return {
          name: i.product?.name ?? "Item",
          size: v?.name ?? null,
          variant_options: v?.options ?? null,
          quantity: i.quantity,
          unit_price: i.unit_price ?? i.product?.price ?? 0,
          slug: i.product?.slug ?? null,
          images: i.product?.images ?? [],
        };
      });
      const subtotal = items.reduce((s: number, i: any) => s + (i.unit_price || 0) * (i.quantity || 1), 0);
      const shipping = Math.max(0, (order.total ?? subtotal) - subtotal);

      const addr = (order.shipping_address ?? {}) as any;
      const customerEmail = addr.email;
      const customerName = addr.full_name || "";

      if (customerEmail) {
        try {
          await supabase.functions.invoke("send-email", {
            headers: { "x-internal-secret": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")! },
            body: {
              template: "order-status",
              to: customerEmail,
              data: {
                customerName,
                orderId,
                status: "cancelled",
                items,
                subtotal,
                shipping,
                total: order.total,
              },
            },
          });
        } catch (e) { console.error("send-email failed:", e); }
      }

      const newText = (cb.message?.text || "")
        .replace(/^🟡/, "🔴")
        .replace(/^🟢/, "🔴")
        + `\n\n❌ Cancelled via Telegram at ${new Date().toLocaleString("en-GB", { hour12: false })}`;

      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/editMessageText`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          text: newText,
          parse_mode: "HTML",
        }),
      });

      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: callbackId, text: "Order cancelled ❌" }),
      });

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Unknown callback action
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackId, text: "Unknown action." }),
    });

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("telegram-webhook error:", err);
    return new Response(JSON.stringify({ error: err?.message || "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});