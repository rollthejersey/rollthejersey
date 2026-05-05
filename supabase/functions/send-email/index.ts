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
const LOGO_BASE64 = "__LOGO_BASE64__";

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
          <img src="${LOGO_URL}" alt="${SITE_NAME}" width="96" height="96" class="rtj-logo" style="display:block;margin:0 auto;width:96px;height:96px;max-width:96px;border:0;outline:none;text-decoration:none;background:${COLOR_INK};">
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
        <div style="display:inline-block;padding:22px 36px;background:${COLOR_CREAM};border:1.5px solid ${COLOR_INK};font-family:'Courier New',Courier,monospace;font-size:38px;font-weight:700;letter-spacing:14px;color:${COLOR_INK};">${escapeHtml(String(d.otp))}</div>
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
        const safeHtml = message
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
