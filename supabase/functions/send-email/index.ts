import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SITE_NAME = "Roll The Jersey";
const SITE_URL = "https://rollthejersey.com";
const LOGO_URL = "https://storage.googleapis.com/gpt-engineer-file-uploads/PetUbAm14cOgN8k1ShfG2EDnz1D2/social-images/social-1776367138512-Screenshot_5.webp";

// ============= EMAIL TEMPLATES =============

function baseLayout(opts: { title: string; preview?: string; bodyHtml: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${opts.title}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0f0f0f;-webkit-font-smoothing:antialiased;">
${opts.preview ? `<div style="display:none;font-size:1px;color:#fff;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${opts.preview}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f5f5;padding:40px 16px;">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e5e5e5;">
      <!-- Header -->
      <tr><td style="padding:32px 40px 24px;border-bottom:1px solid #f0f0f0;text-align:center;">
        <img src="${LOGO_URL}" alt="${SITE_NAME}" width="56" height="56" style="display:inline-block;border-radius:8px;">
        <div style="margin-top:12px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#0f0f0f;font-weight:700;">${SITE_NAME}</div>
      </td></tr>
      <!-- Body -->
      <tr><td style="padding:40px;">${opts.bodyHtml}</td></tr>
      <!-- Footer -->
      <tr><td style="padding:24px 40px 32px;border-top:1px solid #f0f0f0;text-align:center;font-size:12px;color:#888;line-height:1.6;">
        <p style="margin:0 0 6px;">Roll with Style. Wear the Jersey.</p>
        <p style="margin:0 0 12px;"><a href="${SITE_URL}" style="color:#0f0f0f;text-decoration:none;">${SITE_URL.replace("https://","")}</a></p>
        <p style="margin:0;color:#aaa;">© ${new Date().getFullYear()} ${SITE_NAME}. All rights reserved.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

function btn(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr><td style="background:#0f0f0f;padding:14px 28px;"><a href="${href}" style="color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;letter-spacing:0.5px;display:inline-block;">${label}</a></td></tr></table>`;
}

function fmtBDT(n: number) {
  return `৳${Number(n).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

function escapeHtml(s: string) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// ----- Order Confirmation -----
function orderConfirmationHtml(d: { customerName: string; orderId: string; items: any[]; subtotal: number; shipping: number; total: number; address: any }) {
  const itemsRows = d.items.map((i) => `
    <tr>
      <td style="padding:14px 0;border-bottom:1px solid #f0f0f0;font-size:14px;">
        <strong>${escapeHtml(i.name)}</strong>
        ${i.variant ? `<div style="color:#888;font-size:12px;margin-top:2px;">${escapeHtml(i.variant)}</div>` : ""}
        <div style="color:#888;font-size:12px;margin-top:2px;">Qty: ${i.quantity}</div>
      </td>
      <td align="right" style="padding:14px 0;border-bottom:1px solid #f0f0f0;font-size:14px;font-weight:600;white-space:nowrap;">${fmtBDT(i.unit_price * i.quantity)}</td>
    </tr>`).join("");

  const addr = d.address || {};
  const addrLine = [addr.line1, addr.line2, addr.city, addr.division, addr.country].filter(Boolean).join(", ");

  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0f0f0f;">Order confirmed ✓</h1>
    <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.5;">Hi ${escapeHtml(d.customerName || "there")}, thank you for your order. We will contact you within 24 hours to confirm delivery details.</p>

    <div style="background:#fafafa;border:1px solid #f0f0f0;padding:16px 20px;margin:0 0 28px;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">Order ID</div>
      <div style="font-family:monospace;font-size:14px;color:#0f0f0f;">RTJ-${d.orderId.slice(0,8).toUpperCase()}</div>
    </div>

    <h2 style="margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1.5px;color:#888;font-weight:600;">Items</h2>
    <table width="100%" cellpadding="0" cellspacing="0" border="0">${itemsRows}</table>

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">
      <tr><td style="padding:6px 0;color:#555;font-size:14px;">Subtotal</td><td align="right" style="padding:6px 0;font-size:14px;">${fmtBDT(d.subtotal)}</td></tr>
      <tr><td style="padding:6px 0;color:#555;font-size:14px;">Shipping</td><td align="right" style="padding:6px 0;font-size:14px;">${d.shipping === 0 ? "FREE" : fmtBDT(d.shipping)}</td></tr>
      <tr><td style="padding:14px 0 0;border-top:2px solid #0f0f0f;font-weight:700;font-size:16px;">Total</td><td align="right" style="padding:14px 0 0;border-top:2px solid #0f0f0f;font-weight:700;font-size:16px;">${fmtBDT(d.total)}</td></tr>
    </table>

    <h2 style="margin:32px 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1.5px;color:#888;font-weight:600;">Shipping to</h2>
    <p style="margin:0;color:#0f0f0f;font-size:14px;line-height:1.6;">
      <strong>${escapeHtml(d.customerName)}</strong><br>
      ${escapeHtml(addrLine)}
      ${addr.phone ? `<br>${escapeHtml(addr.phone)}` : ""}
    </p>

    ${btn(`${SITE_URL}/account/orders`, "View order")}
  `;
  return baseLayout({ title: `Order confirmed — ${SITE_NAME}`, preview: `Your order RTJ-${d.orderId.slice(0,8).toUpperCase()} is confirmed`, bodyHtml: body });
}

// ----- Order Status Update -----
function orderStatusHtml(d: { customerName: string; orderId: string; status: string; note?: string }) {
  const statusCopy: Record<string, { title: string; msg: string; emoji: string }> = {
    confirmed:  { title: "Order confirmed", msg: "We've confirmed your order and are getting it ready.", emoji: "✓" },
    processing: { title: "Order is being prepared", msg: "Our team is packing your order with care.", emoji: "📦" },
    shipped:    { title: "Order shipped", msg: "Your order is on its way to you.", emoji: "🚚" },
    delivered:  { title: "Order delivered", msg: "Your order has been delivered. Enjoy your jersey!", emoji: "🎉" },
    cancelled:  { title: "Order cancelled", msg: "Your order has been cancelled.", emoji: "✕" },
    pending:    { title: "Order received", msg: "We've received your order.", emoji: "•" },
  };
  const s = statusCopy[d.status] || { title: `Order ${d.status}`, msg: `Your order status changed to ${d.status}.`, emoji: "•" };

  const body = `
    <div style="font-size:42px;line-height:1;margin-bottom:16px;">${s.emoji}</div>
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0f0f0f;">${s.title}</h1>
    <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.5;">Hi ${escapeHtml(d.customerName || "there")}, ${s.msg}</p>

    <div style="background:#fafafa;border:1px solid #f0f0f0;padding:16px 20px;margin:0 0 24px;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">Order ID</div>
      <div style="font-family:monospace;font-size:14px;color:#0f0f0f;">RTJ-${d.orderId.slice(0,8).toUpperCase()}</div>
    </div>

    ${d.note ? `<div style="border-left:3px solid #0f0f0f;background:#fafafa;padding:14px 18px;margin:0 0 24px;font-size:14px;color:#333;line-height:1.5;"><strong style="display:block;margin-bottom:4px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#888;">Note</strong>${escapeHtml(d.note)}</div>` : ""}

    ${btn(`${SITE_URL}/account/orders`, "View order details")}
  `;
  return baseLayout({ title: `${s.title} — ${SITE_NAME}`, preview: s.msg, bodyHtml: body });
}

// ----- Password Reset -----
function passwordResetHtml(d: { customerName: string; resetUrl: string }) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0f0f0f;">Reset your password</h1>
    <p style="margin:0 0 16px;color:#555;font-size:15px;line-height:1.6;">Hi ${escapeHtml(d.customerName || "there")}, we received a request to reset your password. Click the button below to choose a new one.</p>
    ${btn(d.resetUrl, "Reset password")}
    <p style="margin:24px 0 0;color:#888;font-size:13px;line-height:1.6;">This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email — your password will stay the same.</p>
    <p style="margin:16px 0 0;color:#aaa;font-size:12px;line-height:1.5;word-break:break-all;">Or paste this link into your browser:<br><span style="color:#888;">${escapeHtml(d.resetUrl)}</span></p>
  `;
  return baseLayout({ title: `Reset your password — ${SITE_NAME}`, preview: "Reset your Roll The Jersey password", bodyHtml: body });
}

// ----- Email Change Confirmation -----
function emailChangeHtml(d: { customerName: string; oldEmail: string; newEmail: string; confirmUrl?: string }) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0f0f0f;">Confirm your new email</h1>
    <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.6;">Hi ${escapeHtml(d.customerName || "there")}, you requested to change the email on your ${SITE_NAME} account.</p>

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fafafa;border:1px solid #f0f0f0;margin:0 0 24px;">
      <tr><td style="padding:14px 18px;border-bottom:1px solid #f0f0f0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">From</div>
        <div style="font-size:14px;color:#0f0f0f;">${escapeHtml(d.oldEmail)}</div>
      </td></tr>
      <tr><td style="padding:14px 18px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">To</div>
        <div style="font-size:14px;color:#0f0f0f;font-weight:600;">${escapeHtml(d.newEmail)}</div>
      </td></tr>
    </table>

    ${d.confirmUrl ? btn(d.confirmUrl, "Confirm new email") : ""}
    <p style="margin:24px 0 0;color:#888;font-size:13px;line-height:1.6;">If you didn't request this change, please contact us immediately or reset your password.</p>
  `;
  return baseLayout({ title: `Confirm your new email — ${SITE_NAME}`, preview: "Confirm your new email address", bodyHtml: body });
}

// ============= MAIN HANDLER =============

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { template, to, data, fromName, fromEmail, subject: customSubject } = body;

    if (!template || !to) {
      return new Response(JSON.stringify({ error: "Missing 'template' or 'to'" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check site_config for email settings (sender, enabled flag)
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: cfg } = await supabaseAdmin
      .from("site_config")
      .select("value")
      .eq("key", "email_settings")
      .maybeSingle();
    const settings = (cfg?.value as any) || {};
    if (settings.enabled === false) {
      return new Response(JSON.stringify({ skipped: true, reason: "Emails disabled in admin" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const senderName = fromName || settings.fromName || SITE_NAME;
    const senderEmail = fromEmail || settings.fromEmail || "noreply@rollthejersey.com";
    const from = `${senderName} <${senderEmail}>`;

    let html = "";
    let subject = customSubject || "";

    switch (template) {
      case "order-confirmation":
        html = orderConfirmationHtml(data);
        subject ||= `Order confirmed — RTJ-${(data.orderId || "").slice(0,8).toUpperCase()}`;
        break;
      case "order-status":
        html = orderStatusHtml(data);
        subject ||= `Order update: ${data.status} — RTJ-${(data.orderId || "").slice(0,8).toUpperCase()}`;
        break;
      case "password-reset":
        html = passwordResetHtml(data);
        subject ||= `Reset your ${SITE_NAME} password`;
        break;
      case "email-change":
        html = emailChangeHtml(data);
        subject ||= `Confirm your new email — ${SITE_NAME}`;
        break;
      default:
        return new Response(JSON.stringify({ error: `Unknown template: ${template}` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html }),
    });

    const respJson = await resp.json();
    if (!resp.ok) {
      console.error("Resend error:", respJson);
      return new Response(JSON.stringify({ error: respJson, status: resp.status }), {
        status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, id: respJson.id }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("send-email error:", err);
    return new Response(JSON.stringify({ error: err?.message || "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});