import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SITE_NAME = "ROLL THE JERSEY";
const SITE_URL = "https://rollthejersey.com";
const SUPPORT_EMAIL = "support@rollthejersey.com";

// ============ THEME (matches site: Viga, white #FFF, black #171717, sharp edges) ============
// Viga from Google Fonts — supported clients (Apple Mail, iOS Mail, Gmail web on
// some setups) will render Viga; Outlook/Gmail mobile fall back to a bold
// geometric stack that visually matches Viga's character.
const FONT_STACK = `'Viga', 'Trebuchet MS', 'Helvetica Neue', Helvetica, Arial, sans-serif`;
const COLOR_BG = "#ffffff";
const COLOR_INK = "#171717";
const COLOR_MUTED = "#737373";
const COLOR_BORDER = "#e5e5e5";
const COLOR_SUBTLE = "#fafafa";
const COLOR_CREAM = "#f5ecd0"; // matches site --secondary 48 61% 90%

// Brand logo embedded as a CID attachment for instant-load (no external
// fetch, no hotlink-blocking by Gmail/Outlook image proxies). We reference
// it as <img src="cid:rtj-logo">; the actual base64 bytes are attached on
// the Resend payload below.
const LOGO_CID = "rtj-logo@rollthejersey";
const LOGO_SRC = `cid:${LOGO_CID}`;
/**
 * Resolve the active brand logo as base64 from `site_config.logo.base64`,
 * falling back to the bundled DEFAULT_LOGO_BASE64. Called once per send.
 */
async function resolveLogoBase64(): Promise<string> {
  try {
    const supa = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data } = await supa.from("site_config").select("value").eq("key", "logo").maybeSingle();
    const b64 = (data?.value as any)?.base64 as string | undefined;
    if (b64) return b64.startsWith("data:") ? b64.split(",")[1] : b64;
  } catch (_e) { /* fall through to default */ }
  return DEFAULT_LOGO_BASE64;
}
const DEFAULT_LOGO_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAMAAACahl6sAAABVlBMVEVHcEz///8jEAf38+D9/vwwGQ07Hg+xbDi9gk7DkmNOLBi9ilr7+vXRp3n49/G4d0LQnmqoZDJCJhVZNyCZXDFLIhDu4cZyTjOCSiZlQin49OBfLhbXto/Ur4WieFHkz7DFnHLhyafs272LUy1/Wjx4QiFvNxv158eog17avZiNZUP59eHo1rb59uGXbUncw6Dm5eL49OD69uL59uH59eH49OD59eD49OD49OD59eHw7+z59OD49OD59uL489/59uGtk3bCqYv59eH49OD59eAnFQwmEgokEgj18d0lFArx7Nny7tr59OApFw318NswHxXw6te/vqk3Jx7z79xAMSdJOzHt59PDwa1lWU7h3c16bmJvY1hbTkPo4tBSRTrc2Mi+uqqlnY+elYjRzL+2sKHX0sP49umEeWy8tqLIxLawqZyXjoGuo5HNyLaLgXKSiHiIgHmOhn/mhtymAAAAZ3RSTlMA/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/hn+/v7+/v7+/v7+/v7+/v7+Df4o/v7+Bjd4Z/aa7+hX/s6pi+BH/v7C2Lf////////////////////////////////////////////+d8nTMQAAIABJREFUeNrsWGtv2loWvX5VSsa1RomUKlEebRVpbkLpdR5AQl6jJDY++EXtY+IXNmAMGEiA//9l9jH50LmV7syHpM2VWJUii6b0rLPXWntv//bbEkssscQSSyyxxBJLLLHEEkssscQSSyyxxBJL/P84KmwVj3MUCba2CoW/HYWt4s3p1eXt3fVZheAMcH13d3Ffvjq9KW4d/S1IbB2fX11enJU0zWi04jRrDwHtb1mSes2GoWmls4vLq/Pjt12cQvG0fFFhNKOZfptMfTdysGUuYGHshK4/nXxLW6rGnF2UT4tvlEzh+OT+TGMacbvrh9jUJSTLEoFOQB5khCTOxFEw7aVNRju7P3l7hSkcX91WNNsbTl1sSjkD4EHLOmdaOaAonPT8F0gysfvUi1WtcvumuBwVT++BRTzyHVNCiyrAxbvBYNzpDb89ELSHvUl3EETY0qUFTdMJOmlDq9yfFt9KMcrXmuL1fIeTEfDgrCh4mrQTr1k3NMUAKIaiKAzAqLfSh8lT4Fi6LCMZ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";

// ============= LAYOUT =============
function baseLayout(opts: { title: string; preview?: string; bodyHtml: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${opts.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Viga&display=swap" rel="stylesheet">
<!--[if !mso]><!-->
<style>
  @import url('https://fonts.googleapis.com/css2?family=Viga&display=swap');
  @font-face {
    font-family: 'Viga';
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url('https://fonts.gstatic.com/s/viga/v18/xMQbuFFdSaiX_QIjD4e2OX8.woff2') format('woff2');
  }
  body, table, td, div, p, a, span, h1, h2, h3, h4, h5, h6 {
    font-family: 'Viga', 'Trebuchet MS', 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
  }
  /* Force light background — overrides Gmail/Outlook dark mode that was
     turning the email background dark. */
  body, .rtj-bg, .rtj-card, .rtj-header, .rtj-body {
    background-color: ${COLOR_BG} !important;
    color: ${COLOR_INK} !important;
  }
  /* Gmail dark mode overrides */
  u + .body .rtj-bg, u + .body .rtj-card { background-color: ${COLOR_BG} !important; }
  [data-ogsc] .rtj-bg, [data-ogsc] .rtj-card { background-color: ${COLOR_BG} !important; }
  /* Mobile: tighten paddings and shrink fonts */
  @media only screen and (max-width: 520px) {
    .rtj-container { width: 100% !important; max-width: 100% !important; }
    .rtj-header { padding: 24px 18px 20px !important; }
    .rtj-body { padding: 28px 20px 28px !important; }
    .rtj-footer { padding: 24px 18px !important; }
    .rtj-logo { width: 84px !important; height: 84px !important; }
    .rtj-h1 { font-size: 22px !important; }
    .rtj-p { font-size: 14px !important; }
    .rtj-btn-cell { padding: 12px 22px !important; }
    .rtj-footer-link { display: inline-block !important; margin: 4px 6px !important; }
  }
</style>
<!--<![endif]-->
</head>
<body class="body" style="margin:0;padding:0;background:${COLOR_BG};font-family:${FONT_STACK};color:${COLOR_INK};-webkit-font-smoothing:antialiased;">
${opts.preview ? `<div style="display:none;font-size:1px;color:${COLOR_BG};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${opts.preview}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR_BG}" class="rtj-bg" style="background:${COLOR_BG};background-color:${COLOR_BG};">
  <tr><td align="center" bgcolor="${COLOR_BG}" class="rtj-bg" style="padding:0 12px;background:${COLOR_BG};background-color:${COLOR_BG};">
    <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" class="rtj-container rtj-card" bgcolor="${COLOR_BG}" style="max-width:480px;width:100%;background:${COLOR_BG};background-color:${COLOR_BG};border:1px solid ${COLOR_BORDER};">

      <!-- Top thin black bar -->
      <tr><td bgcolor="${COLOR_INK}" style="background:${COLOR_INK};height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr>

      <!-- Header -->
      <tr><td bgcolor="${COLOR_INK}" class="rtj-header" style="padding:28px 24px 22px;text-align:center;border-bottom:1px solid ${COLOR_INK};background:${COLOR_INK} !important;background-color:${COLOR_INK} !important;">
        <a href="${SITE_URL}" style="text-decoration:none;color:${COLOR_BG};">
          <img src="${LOGO_SRC}" alt="${SITE_NAME}" width="96" height="96" class="rtj-logo" style="display:block;margin:0 auto;width:96px;height:96px;max-width:96px;border:0;outline:none;text-decoration:none;background:${COLOR_INK};">
          <div style="margin-top:8px;font-family:${FONT_STACK};font-size:9px;letter-spacing:3px;color:${COLOR_BG};font-weight:600;">ROLL WITH STYLE</div>
        </a>
      </td></tr>

      <!-- Body -->
      <tr><td bgcolor="${COLOR_BG}" class="rtj-body rtj-bg" style="padding:32px 24px 32px;background:${COLOR_BG} !important;background-color:${COLOR_BG} !important;">${opts.bodyHtml}</td></tr>

      <!-- Footer -->
      <tr><td bgcolor="${COLOR_INK}" class="rtj-footer" style="background:${COLOR_INK};padding:24px 22px;text-align:center;color:${COLOR_BG};font-family:${FONT_STACK};">
        <div style="font-size:12px;letter-spacing:3px;font-weight:700;margin-bottom:12px;color:${COLOR_BG};">${SITE_NAME}</div>
        <div style="font-size:10px;letter-spacing:1.2px;color:#a3a3a3;line-height:1.8;margin-bottom:12px;">
          <a href="${SITE_URL}/shop" class="rtj-footer-link" style="color:#a3a3a3;text-decoration:none;margin:0 6px;">SHOP</a>
          <span style="color:#525252;">·</span>
          <a href="${SITE_URL}/account/orders" class="rtj-footer-link" style="color:#a3a3a3;text-decoration:none;margin:0 6px;">ORDERS</a>
          <span style="color:#525252;">·</span>
          <a href="${SITE_URL}/faq" class="rtj-footer-link" style="color:#a3a3a3;text-decoration:none;margin:0 6px;">FAQ</a>
          <span style="color:#525252;">·</span>
          <a href="mailto:${SUPPORT_EMAIL}" class="rtj-footer-link" style="color:#a3a3a3;text-decoration:none;margin:0 6px;">SUPPORT</a>
        </div>
        <div style="font-size:9px;letter-spacing:1px;color:#737373;line-height:1.6;">
          <a href="${SITE_URL}" style="color:#a3a3a3;text-decoration:none;">rollthejersey.com</a><br>
          © ${new Date().getFullYear()} ${SITE_NAME}. ALL RIGHTS RESERVED.
        </div>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

function btn(href: string, label: string, variant: "solid" | "outline" = "solid") {
  if (variant === "outline") {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:20px auto;"><tr><td class="rtj-btn-cell" style="border:1.5px solid ${COLOR_INK};padding:11px 26px;background:${COLOR_BG};"><a href="${href}" style="color:${COLOR_INK};text-decoration:none;font-family:${FONT_STACK};font-size:12px;letter-spacing:2px;display:inline-block;">${label.toUpperCase()}</a></td></tr></table>`;
  }
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:20px auto;"><tr><td class="rtj-btn-cell" style="background:${COLOR_CREAM};padding:11px 26px;border:1.5px solid ${COLOR_INK};"><a href="${href}" style="color:${COLOR_INK};text-decoration:none;font-family:${FONT_STACK};font-size:12px;letter-spacing:2px;display:inline-block;">${label.toUpperCase()}</a></td></tr></table>`;
}

function eyebrow(text: string) {
  return `<div style="font-family:${FONT_STACK};font-size:9px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:10px;">${text.toUpperCase()}</div>`;
}

function bigTitle(text: string) {
  return `<h1 class="rtj-h1" style="margin:0 0 14px;font-family:${FONT_STACK};font-size:24px;font-weight:400;color:${COLOR_INK};line-height:1.2;letter-spacing:-0.3px;">${text}</h1>`;
}

function paragraph(text: string) {
  return `<p class="rtj-p" style="margin:0 0 16px;font-family:${FONT_STACK};font-size:13px;line-height:1.65;color:${COLOR_INK};font-weight:400;">${text}</p>`;
}

function divider() {
  return `<div style="height:1px;background:${COLOR_BORDER};margin:24px 0;line-height:1px;font-size:0;">&nbsp;</div>`;
}

function fmtBDT(n: number) {
  return `৳${Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

function escapeHtml(s: any) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// Strip HTML to plain text — including a plain-text alternative dramatically
// reduces spam score (HTML-only emails are a major spam signal).
function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<br\s*\/?>(?!\n)/gi, "\n")
    .replace(/<\/(p|div|tr|h\d|li)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getProductImage(item: any): string {
  // Try several shapes the cart/product may have
  const imgs = item.images || item.product_images || [];
  if (Array.isArray(imgs) && imgs.length > 0) {
    const first = imgs[0];
    if (typeof first === "string") return first;
    if (first?.url) return first.url;
    if (first?.src) return first.src;
  }
  if (item.image) return item.image;
  if (item.image_url) return item.image_url;
  return "";
}

function shortOrder(id: string) {
  return `RTJ-${(id || "").slice(0, 8).toUpperCase()}`;
}

// ============= PRODUCT TABLE (used in order emails) =============
function productRowsHtml(items: any[]) {
  return items.map((i) => {
    const img = getProductImage(i);
    const lineTotal = (i.unit_price || 0) * (i.quantity || 1);
    // Build size / variant line: prefer explicit size, then variant name, then options map
    const sizeText = i.size || i.variant_name || i.variant || "";
    const optsText = i.variant_options && typeof i.variant_options === "object"
      ? Object.entries(i.variant_options).map(([k, v]) => `${k}: ${v}`).join(" · ")
      : "";
    const sizeLine = sizeText
      ? `<div style="font-family:${FONT_STACK};font-size:12px;color:${COLOR_INK};letter-spacing:1.5px;margin-top:6px;"><span style="color:${COLOR_MUTED};">SIZE</span>&nbsp;&nbsp;${escapeHtml(sizeText)}</div>`
      : "";
    const optsLine = optsText
      ? `<div style="font-family:${FONT_STACK};font-size:11px;color:${COLOR_MUTED};letter-spacing:1.2px;margin-top:4px;">${escapeHtml(optsText)}</div>`
      : "";
    const sku = i.sku ? `<div style="font-family:${FONT_STACK};font-size:10px;color:${COLOR_MUTED};letter-spacing:1.5px;margin-top:4px;">SKU: ${escapeHtml(i.sku)}</div>` : "";
    return `
      <tr>
        <td style="padding:18px 0;border-bottom:1px solid ${COLOR_BORDER};vertical-align:top;width:88px;">
          ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(i.name)}" width="72" height="72" style="display:block;width:72px;height:72px;object-fit:cover;border:1px solid ${COLOR_BORDER};background:${COLOR_SUBTLE};">` : `<div style="width:72px;height:72px;background:${COLOR_SUBTLE};border:1px solid ${COLOR_BORDER};"></div>`}
        </td>
        <td style="padding:18px 0 18px 16px;border-bottom:1px solid ${COLOR_BORDER};vertical-align:top;font-family:${FONT_STACK};">
          <div style="font-size:14px;color:${COLOR_INK};line-height:1.4;letter-spacing:0.3px;">${escapeHtml(i.name)}</div>
          ${sizeLine}
          ${optsLine}
          ${sku}
          <div style="font-family:${FONT_STACK};font-size:12px;color:${COLOR_INK};letter-spacing:1.5px;margin-top:6px;"><span style="color:${COLOR_MUTED};">QTY</span>&nbsp;&nbsp;${i.quantity}&nbsp;&nbsp;<span style="color:${COLOR_MUTED};">·</span>&nbsp;&nbsp;<span style="color:${COLOR_MUTED};">UNIT</span>&nbsp;&nbsp;${fmtBDT(i.unit_price || 0)}</div>
        </td>
        <td align="right" style="padding:18px 0;border-bottom:1px solid ${COLOR_BORDER};vertical-align:top;font-family:${FONT_STACK};font-size:14px;color:${COLOR_INK};white-space:nowrap;letter-spacing:0.5px;">${fmtBDT(lineTotal)}</td>
      </tr>`;
  }).join("");
}

// ============= 1. ORDER CONFIRMATION =============
function orderConfirmationHtml(d: any) {
  const subtotal = d.subtotal ?? d.items?.reduce((s: number, i: any) => s + (i.unit_price || 0) * (i.quantity || 1), 0) ?? 0;
  const shipping = d.shipping ?? 0;
  const total = d.total ?? (subtotal + shipping);
  const addr = d.address || {};
  const addrLine = [addr.line1, addr.line2, addr.city, addr.division, addr.postal_code, addr.country].filter(Boolean).join(", ");

  const body = `
    ${eyebrow("Order Confirmed · Day 0")}
    ${bigTitle("Thank you for your order.")}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, we've received your order and our team will contact you within 24 hours to confirm delivery details. Get ready to roll.`)}

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 24px;border:1px solid ${COLOR_BORDER};">
      <tr>
        <td style="padding:18px 22px;border-right:1px solid ${COLOR_BORDER};font-family:${FONT_STACK};">
          <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">ORDER ID</div>
          <div style="font-size:15px;color:${COLOR_INK};letter-spacing:1px;">${shortOrder(d.orderId)}</div>
        </td>
        <td style="padding:18px 22px;font-family:${FONT_STACK};">
          <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">PLACED</div>
          <div style="font-size:15px;color:${COLOR_INK};letter-spacing:0.5px;">${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()}</div>
        </td>
      </tr>
    </table>

    ${eyebrow("Your Items")}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:2px solid ${COLOR_INK};">
      ${productRowsHtml(d.items || [])}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;font-family:${FONT_STACK};">
      <tr><td style="padding:6px 0;color:${COLOR_MUTED};font-size:13px;letter-spacing:0.5px;">Subtotal</td><td align="right" style="padding:6px 0;font-size:14px;color:${COLOR_INK};">${fmtBDT(subtotal)}</td></tr>
      <tr><td style="padding:6px 0;color:${COLOR_MUTED};font-size:13px;letter-spacing:0.5px;">Shipping</td><td align="right" style="padding:6px 0;font-size:14px;color:${COLOR_INK};">${shipping === 0 ? "FREE" : fmtBDT(shipping)}</td></tr>
      <tr><td style="padding:16px 0 0;border-top:2px solid ${COLOR_INK};font-size:13px;letter-spacing:2px;color:${COLOR_INK};">TOTAL</td><td align="right" style="padding:16px 0 0;border-top:2px solid ${COLOR_INK};font-size:18px;color:${COLOR_INK};letter-spacing:0.5px;">${fmtBDT(total)}</td></tr>
    </table>

    ${divider()}

    <table width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td style="vertical-align:top;width:50%;padding-right:16px;font-family:${FONT_STACK};">
          ${eyebrow("Shipping To")}
          <div style="font-size:14px;color:${COLOR_INK};line-height:1.7;">
            <strong style="font-weight:400;">${escapeHtml(d.customerName)}</strong><br>
            <span style="color:${COLOR_MUTED};">${escapeHtml(addrLine)}</span>
            ${addr.phone ? `<br><span style="color:${COLOR_MUTED};">${escapeHtml(addr.phone)}</span>` : ""}
          </div>
        </td>
        <td style="vertical-align:top;width:50%;padding-left:16px;font-family:${FONT_STACK};">
          ${eyebrow("What's Next")}
          <div style="font-size:13px;color:${COLOR_MUTED};line-height:1.7;">
            We'll call you within 24h to confirm. Then your jersey ships fast.
          </div>
        </td>
      </tr>
    </table>

    <div style="text-align:center;">${btn(`${SITE_URL}/account/orders`, "Track your order")}</div>
  `;
  return baseLayout({ title: `Order ${shortOrder(d.orderId)} confirmed`, preview: `Order ${shortOrder(d.orderId)} confirmed — thank you for rolling with us.`, bodyHtml: body });
}

// ============= 2. ORDER STATUS / SHIPPING UPDATE =============
function orderStatusHtml(d: any) {
  const map: Record<string, { eyebrow: string; title: string; msg: string }> = {
    confirmed:  { eyebrow: "Order Confirmed", title: "Your order is confirmed.", msg: "We've confirmed your order and our team is preparing it for dispatch." },
    processing: { eyebrow: "Now Processing", title: "We're packing it up.", msg: "Our team is carefully packing your order. You'll get tracking info as soon as it ships." },
    shipped:    { eyebrow: "Shipped · Day 1-2", title: "Your order is on the way.", msg: "Your jersey just left our warehouse and is heading your way. Track it below to see where it is." },
    delivered:  { eyebrow: "Delivered", title: "It's here. Roll with style.", msg: "Your order has been delivered. We hope you love it — tag us when you wear it." },
    cancelled:  { eyebrow: "Cancelled", title: "Your order has been cancelled.", msg: "If this was a mistake, please reply to this email and we'll sort it out right away." },
    pending:    { eyebrow: "Order Received", title: "We've received your order.", msg: "Thanks for your order — we'll be in touch shortly to confirm the details." },
  };
  const s = map[d.status] || { eyebrow: `Status: ${d.status}`, title: `Order ${d.status}`, msg: `Your order status changed to ${d.status}.` };

  const tracking = d.trackingNumber || d.tracking_number;
  const trackingUrl = d.trackingUrl || d.tracking_url;
  const carrier = d.carrier || "Courier";

  // Receipt-style item table (renders only when items are passed)
  const items = Array.isArray(d.items) ? d.items : [];
  const subtotal = d.subtotal ?? items.reduce((sum: number, it: any) => sum + (it.unit_price || 0) * (it.quantity || 1), 0);
  const shipping = d.shipping ?? 0;
  const total = d.total ?? (subtotal + shipping);
  const hasItems = items.length > 0;

  const receiptBlock = hasItems ? `
    ${eyebrow("Order Receipt")}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:2px solid ${COLOR_INK};">
      ${productRowsHtml(items)}
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;font-family:${FONT_STACK};">
      <tr><td style="padding:6px 0;color:${COLOR_MUTED};font-size:13px;letter-spacing:0.5px;">Subtotal</td><td align="right" style="padding:6px 0;font-size:14px;color:${COLOR_INK};">${fmtBDT(subtotal)}</td></tr>
      <tr><td style="padding:6px 0;color:${COLOR_MUTED};font-size:13px;letter-spacing:0.5px;">Shipping</td><td align="right" style="padding:6px 0;font-size:14px;color:${COLOR_INK};">${shipping === 0 ? "FREE" : fmtBDT(shipping)}</td></tr>
      <tr><td style="padding:16px 0 0;border-top:2px solid ${COLOR_INK};font-size:13px;letter-spacing:2px;color:${COLOR_INK};">TOTAL</td><td align="right" style="padding:16px 0 0;border-top:2px solid ${COLOR_INK};font-size:18px;color:${COLOR_INK};letter-spacing:0.5px;">${fmtBDT(total)}</td></tr>
    </table>
    ${divider()}
  ` : "";

  const body = `
    ${eyebrow(s.eyebrow)}
    ${bigTitle(s.title)}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, ${s.msg}`)}

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0;border:1px solid ${COLOR_BORDER};">
      <tr><td style="padding:18px 22px;border-bottom:1px solid ${COLOR_BORDER};font-family:${FONT_STACK};">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">ORDER ID</div>
        <div style="font-size:15px;color:${COLOR_INK};letter-spacing:1px;">${shortOrder(d.orderId)}</div>
      </td></tr>
      ${tracking ? `
      <tr><td style="padding:18px 22px;border-bottom:1px solid ${COLOR_BORDER};font-family:${FONT_STACK};">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">${escapeHtml(carrier).toUpperCase()} TRACKING</div>
        <div style="font-size:15px;color:${COLOR_INK};letter-spacing:1px;">${escapeHtml(tracking)}</div>
      </td></tr>` : ""}
      <tr><td style="padding:18px 22px;font-family:${FONT_STACK};">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">STATUS</div>
        <div style="font-size:15px;color:${COLOR_INK};letter-spacing:1.5px;text-transform:uppercase;">${escapeHtml(d.status)}</div>
      </td></tr>
    </table>

    ${receiptBlock}

    ${d.note ? `
    <div style="border-left:3px solid ${COLOR_INK};background:${COLOR_SUBTLE};padding:18px 22px;margin:0 0 28px;font-family:${FONT_STACK};">
      <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:8px;">NOTE FROM THE TEAM</div>
      <div style="font-size:14px;color:${COLOR_INK};line-height:1.6;">${escapeHtml(d.note)}</div>
    </div>` : ""}

    <div style="text-align:center;">
      ${trackingUrl ? btn(trackingUrl, "Track your shipment") : btn(`${SITE_URL}/account/orders`, "View order details")}
    </div>
  `;
  return baseLayout({ title: `${s.title} — ${shortOrder(d.orderId)}`, preview: s.msg, bodyHtml: body });
}

// ============= 3. PASSWORD RESET =============
function passwordResetHtml(d: any) {
  const body = `
    ${eyebrow("Account Security")}
    ${bigTitle("Reset your password.")}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, we received a request to reset the password for your ${SITE_NAME} account. Tap below to choose a new one.`)}

    <div style="text-align:center;">${btn(d.resetUrl, "Reset password")}</div>

    ${divider()}

    <div style="font-family:${FONT_STACK};font-size:12px;color:${COLOR_MUTED};line-height:1.7;">
      <p style="margin:0 0 12px;">This link expires in 1 hour. If you didn't request a reset, you can safely ignore this email — your password stays the same.</p>
      <p style="margin:0;color:${COLOR_MUTED};word-break:break-all;font-size:11px;">Or paste this link into your browser:<br><span style="color:${COLOR_INK};">${escapeHtml(d.resetUrl)}</span></p>
    </div>
  `;
  return baseLayout({ title: `Reset your password`, preview: `Reset your ${SITE_NAME} password`, bodyHtml: body });
}

// ============= 4. EMAIL CHANGE =============
function emailChangeHtml(d: any) {
  const body = `
    ${eyebrow("Account Update")}
    ${bigTitle("Confirm your new email.")}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, you requested to change the email on your ${SITE_NAME} account. Use the code below to complete the switch.`)}

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 32px;border:1px solid ${COLOR_BORDER};font-family:${FONT_STACK};">
      <tr><td style="padding:18px 22px;border-bottom:1px solid ${COLOR_BORDER};">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">FROM</div>
        <div style="font-size:14px;color:${COLOR_MUTED};">${escapeHtml(d.oldEmail)}</div>
      </td></tr>
      <tr><td style="padding:18px 22px;">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">TO</div>
        <div style="font-size:14px;color:${COLOR_INK};letter-spacing:0.5px;">${escapeHtml(d.newEmail)}</div>
      </td></tr>
    </table>

    ${d.otp ? `
      <div style="text-align:center;margin:8px 0 28px;">
        <div style="font-family:${FONT_STACK};font-size:10px;letter-spacing:3px;color:${COLOR_MUTED};margin-bottom:14px;">YOUR VERIFICATION CODE</div>
        <div style="display:inline-block;padding:22px 36px;background:${COLOR_CREAM};border:1.5px solid ${COLOR_INK};font-family:${FONT_STACK};font-size:38px;font-weight:400;letter-spacing:14px;color:${COLOR_INK};">${escapeHtml(String(d.otp))}</div>
        <div style="font-family:${FONT_STACK};font-size:11px;letter-spacing:1px;color:${COLOR_MUTED};margin-top:14px;">Expires in 10 minutes.</div>
      </div>
    ` : (d.confirmUrl ? `<div style="text-align:center;">${btn(d.confirmUrl, "Confirm new email")}</div>` : "")}

    ${divider()}
    <div style="font-family:${FONT_STACK};font-size:12px;color:${COLOR_MUTED};line-height:1.7;">
      Didn't request this? Ignore this email — your address won't change. If you suspect someone is trying to access your account, reset your password immediately.
    </div>
  `;
  return baseLayout({ title: `Confirm your new email`, preview: "Confirm your new email address", bodyHtml: body });
}

// ============= 5. PRODUCT EDUCATION / ONBOARDING (Day 3-7) =============
function onboardingHtml(d: any) {
  const items = d.items || [];
  const body = `
    ${eyebrow("Care Guide · Day 3-7")}
    ${bigTitle("Make your jersey last.")}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, your jersey should be with you by now. Here's how to keep it looking sharp for seasons to come.`)}

    ${items.length ? `
    ${eyebrow("Your Recent Order")}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:2px solid ${COLOR_INK};margin-bottom:32px;">
      ${productRowsHtml(items.slice(0, 3))}
    </table>` : ""}

    ${eyebrow("Wash & Care")}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;font-family:${FONT_STACK};">
      <tr><td style="padding:14px 0;border-bottom:1px solid ${COLOR_BORDER};font-size:13px;color:${COLOR_INK};line-height:1.6;"><strong style="font-weight:400;letter-spacing:1px;">01 ·</strong>&nbsp;&nbsp;Wash inside-out in cold water (max 30°C)</td></tr>
      <tr><td style="padding:14px 0;border-bottom:1px solid ${COLOR_BORDER};font-size:13px;color:${COLOR_INK};line-height:1.6;"><strong style="font-weight:400;letter-spacing:1px;">02 ·</strong>&nbsp;&nbsp;Use mild detergent — no bleach, no fabric softener</td></tr>
      <tr><td style="padding:14px 0;border-bottom:1px solid ${COLOR_BORDER};font-size:13px;color:${COLOR_INK};line-height:1.6;"><strong style="font-weight:400;letter-spacing:1px;">03 ·</strong>&nbsp;&nbsp;Air dry in shade — never tumble dry</td></tr>
      <tr><td style="padding:14px 0;border-bottom:1px solid ${COLOR_BORDER};font-size:13px;color:${COLOR_INK};line-height:1.6;"><strong style="font-weight:400;letter-spacing:1px;">04 ·</strong>&nbsp;&nbsp;Iron on low heat, never directly on prints</td></tr>
      <tr><td style="padding:14px 0;font-size:13px;color:${COLOR_INK};line-height:1.6;"><strong style="font-weight:400;letter-spacing:1px;">05 ·</strong>&nbsp;&nbsp;Store folded — hangers stretch the shoulders</td></tr>
    </table>

    <div style="text-align:center;">${btn(`${SITE_URL}/faq`, "Read full care guide", "outline")}</div>
  `;
  return baseLayout({ title: "Care guide for your jersey", preview: "Keep your jersey looking sharp — wash & care tips inside.", bodyHtml: body });
}

// ============= 6. REVIEW REQUEST (Day 14-21) =============
function reviewRequestHtml(d: any) {
  const items = d.items || [];
  const reviewUrl = d.reviewUrl || `${SITE_URL}/account/orders`;

  const reviewItems = items.slice(0, 3).map((i: any) => {
    const img = getProductImage(i);
    const productUrl = i.slug ? `${SITE_URL}/product/${i.slug}` : `${SITE_URL}/account/orders`;
    return `
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;border:1px solid ${COLOR_BORDER};">
        <tr>
          <td style="padding:16px;width:80px;vertical-align:middle;">
            ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(i.name)}" width="64" height="64" style="display:block;width:64px;height:64px;object-fit:cover;border:1px solid ${COLOR_BORDER};">` : `<div style="width:64px;height:64px;background:${COLOR_SUBTLE};border:1px solid ${COLOR_BORDER};"></div>`}
          </td>
          <td style="padding:16px 16px 16px 0;vertical-align:middle;font-family:${FONT_STACK};">
            <div style="font-size:13px;color:${COLOR_INK};line-height:1.4;letter-spacing:0.3px;">${escapeHtml(i.name)}</div>
            ${i.variant ? `<div style="font-size:11px;color:${COLOR_MUTED};letter-spacing:1px;margin-top:4px;">${escapeHtml(i.variant)}</div>` : ""}
          </td>
          <td align="right" style="padding:16px;vertical-align:middle;">
            <a href="${productUrl}" style="font-family:${FONT_STACK};font-size:11px;letter-spacing:2px;color:${COLOR_INK};text-decoration:none;border-bottom:1.5px solid ${COLOR_INK};padding-bottom:2px;">REVIEW &rarr;</a>
          </td>
        </tr>
      </table>`;
  }).join("");

  const body = `
    ${eyebrow("How's it fitting? · Day 14-21")}
    ${bigTitle("Tell us how you're rolling.")}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, you've been wearing your gear for a couple of weeks now. We'd love to hear how it's holding up — your review helps other fans pick the right fit.`)}

    ${reviewItems ? `${eyebrow("Review Your Items")}<div style="margin-top:12px;">${reviewItems}</div>` : ""}

    <div style="text-align:center;margin-top:8px;">${btn(reviewUrl, "Leave a review")}</div>

    ${divider()}

    <div style="text-align:center;font-family:${FONT_STACK};">
      <div style="font-size:11px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:8px;">SHARE YOUR FIT</div>
      <div style="font-size:13px;color:${COLOR_INK};line-height:1.6;">Tag <strong style="font-weight:400;">@rollthejersey</strong> on Instagram for a chance to be featured.</div>
    </div>
  `;
  return baseLayout({ title: "How's your jersey?", preview: "Share a quick review — help other fans pick the right fit.", bodyHtml: body });
}

// ============= 7. CROSS-SELL / RECOMMENDATIONS =============
function crossSellHtml(d: any) {
  const recs = d.recommendations || [];
  const recItems = recs.slice(0, 4).map((r: any) => {
    const img = getProductImage(r);
    const url = r.slug ? `${SITE_URL}/product/${r.slug}` : `${SITE_URL}/shop`;
    return `
      <td style="width:50%;padding:8px;vertical-align:top;">
        <a href="${url}" style="text-decoration:none;color:${COLOR_INK};">
          ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(r.name)}" width="100%" style="display:block;width:100%;height:auto;border:1px solid ${COLOR_BORDER};background:${COLOR_SUBTLE};">` : `<div style="width:100%;aspect-ratio:1;background:${COLOR_SUBTLE};border:1px solid ${COLOR_BORDER};"></div>`}
          <div style="padding:12px 4px 0;font-family:${FONT_STACK};">
            <div style="font-size:13px;color:${COLOR_INK};line-height:1.4;letter-spacing:0.3px;">${escapeHtml(r.name)}</div>
            <div style="font-size:13px;color:${COLOR_INK};letter-spacing:0.5px;margin-top:6px;">${fmtBDT(r.price || 0)}</div>
          </div>
        </a>
      </td>`;
  });

  // Build rows of 2
  let recHtml = "";
  for (let i = 0; i < recItems.length; i += 2) {
    recHtml += `<tr>${recItems[i] || ""}${recItems[i + 1] || `<td style="width:50%;"></td>`}</tr>`;
  }

  const body = `
    ${eyebrow("Picked For You")}
    ${bigTitle(d.title || "Complete the look.")}
    ${paragraph(d.intro || `Hi ${escapeHtml(d.customerName || "there")}, based on your recent order, we think these would roll perfectly with your collection.`)}

    ${recHtml ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px -8px;">${recHtml}</table>` : ""}

    <div style="text-align:center;">${btn(`${SITE_URL}/shop`, "Shop the collection")}</div>
  `;
  return baseLayout({ title: "Picked for you", preview: "New gear that pairs perfectly with your recent order.", bodyHtml: body });
}

// ============= 8. REPLENISHMENT / REORDER REMINDER =============
function replenishmentHtml(d: any) {
  const items = d.items || [];
  const body = `
    ${eyebrow("Time to Restock")}
    ${bigTitle("Ready for round two?")}
    ${paragraph(`Hi ${escapeHtml(d.customerName || "there")}, it's been a while since your last order with us. If your favorites are getting worn in, here's a quick way to grab another.`)}

    ${items.length ? `
    ${eyebrow("Last Order")}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:2px solid ${COLOR_INK};margin-bottom:24px;">
      ${productRowsHtml(items.slice(0, 3))}
    </table>` : ""}

    <div style="text-align:center;">${btn(d.reorderUrl || `${SITE_URL}/account/orders`, "Reorder now")}</div>

    ${divider()}

    <div style="text-align:center;font-family:${FONT_STACK};font-size:12px;color:${COLOR_MUTED};line-height:1.7;">
      New season drops weekly. Check the latest at <a href="${SITE_URL}/shop" style="color:${COLOR_INK};text-decoration:none;border-bottom:1px solid ${COLOR_INK};">rollthejersey.com</a>
    </div>
  `;
  return baseLayout({ title: "Ready for round two?", preview: "Your favorites are one tap away.", bodyHtml: body });
}

// ============= 9. SUPPORT / HELP =============
function supportHtml(d: any) {
  const body = `
    ${eyebrow("We're Here to Help")}
    ${bigTitle(d.title || "Need a hand?")}
    ${paragraph(d.message || `Hi ${escapeHtml(d.customerName || "there")}, our team is here to help with anything — sizing, shipping, returns, or just product questions.`)}

    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0;border:1px solid ${COLOR_BORDER};font-family:${FONT_STACK};">
      <tr><td style="padding:18px 22px;border-bottom:1px solid ${COLOR_BORDER};">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">EMAIL SUPPORT</div>
        <a href="mailto:${SUPPORT_EMAIL}" style="font-size:15px;color:${COLOR_INK};text-decoration:none;letter-spacing:0.5px;">${SUPPORT_EMAIL}</a>
      </td></tr>
      <tr><td style="padding:18px 22px;border-bottom:1px solid ${COLOR_BORDER};">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">FAQ</div>
        <a href="${SITE_URL}/faq" style="font-size:15px;color:${COLOR_INK};text-decoration:none;letter-spacing:0.5px;">Browse common questions</a>
      </td></tr>
      <tr><td style="padding:18px 22px;">
        <div style="font-size:10px;letter-spacing:2.5px;color:${COLOR_MUTED};margin-bottom:6px;">YOUR ORDERS</div>
        <a href="${SITE_URL}/account/orders" style="font-size:15px;color:${COLOR_INK};text-decoration:none;letter-spacing:0.5px;">View order history</a>
      </td></tr>
    </table>

    <div style="text-align:center;">${btn(`${SITE_URL}/faq`, "Visit help center", "outline")}</div>
  `;
  return baseLayout({ title: "We're here to help", preview: "Get help with your order, sizing, shipping, or anything else.", bodyHtml: body });
}

// ============= MAIN HANDLER =============
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // ===== AUTH GATE =====
    // send-email must NOT be a public open relay. Accept the request only when:
    //  (a) the caller is a signed-in Supabase user (admin/customer in app), OR
    //  (b) another edge function called us with the internal shared secret
    //      (we reuse SUPABASE_SERVICE_ROLE_KEY which is never exposed to the
    //      browser; see request-password-reset / telegram-webhook).
    const internalSecret = req.headers.get("x-internal-secret");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const isInternal = internalSecret && internalSecret === serviceRoleKey;

    if (!isInternal) {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const anon = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } },
      );
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error: claimsErr } = await anon.auth.getClaims(token);
      if (claimsErr || !claims?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Only admins may invoke send-email directly. Non-admin callers (regular
      // signed-in customers) must NOT be able to send branded emails to
      // arbitrary recipients with caller-controlled URLs — that's a phishing
      // vector. Internal flows (password reset, order confirmation, etc.) call
      // this function with the x-internal-secret header instead.
      const callerId = claims.claims.sub as string;
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { data: roleRow } = await adminClient
        .from("user_roles")
        .select("role")
        .eq("user_id", callerId)
        .eq("role", "admin")
        .maybeSingle();
      if (!roleRow) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const body = await req.json();
    const { template, to, data, fromName, fromEmail, subject: customSubject, preview, replyToMessageId } = body;

    if (!template || (!to && !preview)) {
      return new Response(JSON.stringify({ error: "Missing 'template' or 'to'" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY && !preview) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let settings: any = {};
    if (!preview) {
      const supabaseAdmin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { data: cfg } = await supabaseAdmin
        .from("site_config")
        .select("value")
        .eq("key", "email_settings")
        .maybeSingle();
      settings = (cfg?.value as any) || {};
    }
    if (!preview && settings.enabled === false) {
      return new Response(JSON.stringify({ skipped: true, reason: "Emails disabled in admin" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const senderName = fromName || settings.fromName || "Roll The Jersey Support";
    const senderEmail = fromEmail || settings.fromEmail || SUPPORT_EMAIL;
    const from = `${senderName} <${senderEmail}>`;

    let html = "";
    let subject = customSubject || "";

    switch (template) {
      case "order-confirmation":
        html = orderConfirmationHtml(data);
        subject ||= `Order confirmed — ${shortOrder(data.orderId)}`;
        break;
      case "order-status":
      case "shipping-update":
        html = orderStatusHtml(data);
        subject ||= `Order ${data.status} — ${shortOrder(data.orderId)}`;
        break;
      case "password-reset":
        html = passwordResetHtml(data);
        subject ||= `Reset your Roll The Jersey password`;
        break;
      case "email-change":
        html = emailChangeHtml(data);
        subject ||= `Confirm your new email`;
        break;
      case "onboarding":
      case "product-care":
        html = onboardingHtml(data);
        subject ||= `Make your jersey last — care guide inside`;
        break;
      case "review-request":
        html = reviewRequestHtml(data);
        subject ||= `How's your jersey fitting?`;
        break;
      case "cross-sell":
      case "recommendations":
        html = crossSellHtml(data);
        subject ||= `Picked for you — complete the look`;
        break;
      case "replenishment":
      case "reorder-reminder":
        html = replenishmentHtml(data);
        subject ||= `Ready for round two?`;
        break;
      case "support":
        html = supportHtml(data);
        subject ||= `We're here to help`;
        break;
      case "reply": {
        // Plain admin reply — wrap the message in the standard layout
        const message: string = data?.message || "";
        // Sanitize: strip ALL HTML tags before re-wrapping. Prevents HTML
        // injection in admin reply emails (script/style/img/etc).
        const stripped = message
          .replace(/<\/?[^>]+>/g, "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        const safeHtml = stripped
          .split(/\n{2,}/)
          .map((p: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:${COLOR_INK};">${p.replace(/\n/g, "<br>")}</p>`)
          .join("");
        html = baseLayout({
          title: subject || "Message from Roll The Jersey",
          preview: (message || "").slice(0, 100),
          bodyHtml: `<div style="font-size:15px;line-height:1.7;color:${COLOR_INK};">${safeHtml}</div>`,
        });
        subject ||= "Re: your message";
        break;
      }
      default:
        return new Response(JSON.stringify({ error: `Unknown template: ${template}` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    // Preview mode: return the rendered HTML and subject without sending
    if (preview) {
      return new Response(JSON.stringify({ preview: true, subject, html }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const logoBase64 = await resolveLogoBase64();
    const extraHeaders: Record<string, string> = {
      "List-Unsubscribe": `<mailto:${SUPPORT_EMAIL}?subject=unsubscribe>, <${SITE_URL}/account/profile>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    };
    if (replyToMessageId) {
      extraHeaders["In-Reply-To"] = replyToMessageId;
      extraHeaders["References"] = replyToMessageId;
    }

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(to) ? to : [to],
        reply_to: SUPPORT_EMAIL,
        subject,
        html,
        text: htmlToPlainText(html),
        headers: extraHeaders,
        attachments: [
          {
            filename: "logo.png",
            content: logoBase64,
            content_id: LOGO_CID,
            // Inline disposition so Gmail/Outlook render via cid:, not attach.
            disposition: "inline",
            type: "image/png",
          },
        ],
      }),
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
