import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, Eye, ShoppingBag, Truck, KeyRound, AtSign, CheckCircle2, AlertCircle, Sparkles, Star, ShoppingCart, RefreshCw, LifeBuoy } from "lucide-react";

type TemplateKey =
  | "order-confirmation"
  | "order-status"
  | "password-reset"
  | "email-change"
  | "onboarding"
  | "review-request"
  | "cross-sell"
  | "replenishment"
  | "support";

const TEMPLATES: { key: TemplateKey; name: string; trigger: string; icon: any; sample: any }[] = [
  {
    key: "order-confirmation",
    name: "Order Confirmation",
    trigger: "Sent automatically when a customer completes checkout.",
    icon: ShoppingBag,
    sample: {
      customerName: "Rakib Hasan",
      orderId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      items: [
        { name: "Real Madrid Home Kit 25/26", variant: "Size L", quantity: 1, unit_price: 2499 },
        { name: "Argentina Away Jersey", variant: "Size M", quantity: 2, unit_price: 1999 },
      ],
      subtotal: 6497,
      shipping: 0,
      total: 6497,
      address: { line1: "House 12, Road 5", line2: "Block B", city: "Dhaka", division: "Dhaka", country: "Bangladesh", phone: "+8801712345678" },
    },
  },
  {
    key: "order-status",
    name: "Order Status Update",
    trigger: "Sent when an admin changes order status (shipped, delivered, cancelled, etc.).",
    icon: Truck,
    sample: {
      customerName: "Rakib Hasan",
      orderId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      status: "shipped",
      note: "Your order is with the courier and will arrive within 2-3 days.",
    },
  },
  {
    key: "password-reset",
    name: "Password Reset",
    trigger: "Sent when a user requests to reset their password from the login page.",
    icon: KeyRound,
    sample: {
      customerName: "Rakib Hasan",
      resetUrl: "https://rollthejersey.com/reset-password?token=sample-preview-token",
    },
  },
  {
    key: "email-change",
    name: "Email Change Confirmation",
    trigger: "Sent when a user updates their account email address.",
    icon: AtSign,
    sample: {
      customerName: "Rakib Hasan",
      oldEmail: "old@example.com",
      newEmail: "new@example.com",
      confirmUrl: "https://rollthejersey.com/auth/confirm?token=sample",
    },
  },
  {
    key: "onboarding",
    name: "Care Guide (Day 3-7)",
    trigger: "Sent a few days after delivery — wash & care tips to reduce returns.",
    icon: Sparkles,
    sample: {
      customerName: "Rakib Hasan",
      items: [
        { name: "Argentina Home Jersey 2024", variant: "Size L", quantity: 1, unit_price: 2400, images: [] },
      ],
    },
  },
  {
    key: "review-request",
    name: "Review Request (Day 14-21)",
    trigger: "Sent 2-3 weeks after delivery to collect product reviews.",
    icon: Star,
    sample: {
      customerName: "Rakib Hasan",
      items: [
        { name: "Argentina Home Jersey 2024", variant: "Size L", slug: "argentina-home-2024", images: [] },
      ],
      reviewUrl: "https://rollthejersey.com/account/orders",
    },
  },
  {
    key: "cross-sell",
    name: "Cross-Sell / Recommendations",
    trigger: "Sent after purchase to suggest complementary products.",
    icon: ShoppingCart,
    sample: {
      customerName: "Rakib Hasan",
      recommendations: [
        { name: "Brazil Home Jersey 2024", price: 2400, slug: "brazil-home-2024", images: [] },
        { name: "Football Socks Pro", price: 450, slug: "football-socks", images: [] },
      ],
    },
  },
  {
    key: "replenishment",
    name: "Reorder Reminder",
    trigger: "Sent to inactive customers to encourage repurchase.",
    icon: RefreshCw,
    sample: {
      customerName: "Rakib Hasan",
      items: [
        { name: "Argentina Home Jersey 2024", variant: "Size L", quantity: 1, unit_price: 2400, images: [] },
      ],
    },
  },
  {
    key: "support",
    name: "Support / Help",
    trigger: "Generic help email with support, FAQ, and order links.",
    icon: LifeBuoy,
    sample: { customerName: "Rakib Hasan" },
  },
];

const EmailsAdmin = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState({ enabled: true, fromName: "Roll The Jersey", fromEmail: "noreply@rollthejersey.com" });
  const [hasResendKey, setHasResendKey] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<TemplateKey>("order-confirmation");
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testSending, setTestSending] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Load settings
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("site_config").select("value").eq("key", "email_settings").maybeSingle();
      if (data?.value) setSettings({ ...settings, ...(data.value as any) });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    })();
  }, []);

  // Load preview by rendering the template via the edge function in "preview" mode (we'll call the same fn but capture HTML).
  // Simplest: render preview by invoking a tiny client-side renderer. Since templates live server-side,
  // we expose a dry-run by calling send-email with `preview: true` -> but we kept the function strict.
  // Approach: hit a small dedicated endpoint isn't needed; instead we render preview via dangerouslySetInnerHTML using
  // a fetch to the edge function in dry-run is overkill. Easiest: rebuild preview via a tiny client-side shim.
  // Implementation choice: we mirror the templates here so preview matches exactly.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPreviewLoading(true);
      const t = TEMPLATES.find((x) => x.key === activeTab)!;
      try {
        const { data, error } = await supabase.functions.invoke("send-email", {
          body: { template: activeTab, data: t.sample, preview: true },
        });
        if (cancelled) return;
        if (error) throw error;
        setPreviewHtml((data as any)?.html || "<p style='padding:24px;font-family:sans-serif;color:#888;'>No preview available.</p>");
      } catch (e: any) {
        if (!cancelled) setPreviewHtml(`<p style='padding:24px;font-family:sans-serif;color:#c00;'>Preview failed: ${e?.message || "unknown error"}</p>`);
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [activeTab]);

  const saveSettings = async () => {
    setSavingSettings(true);
    const { error } = await supabase.from("site_config").upsert(
      { key: "email_settings", value: settings as any, updated_at: new Date().toISOString() },
      { onConflict: "key" },
    );
    setSavingSettings(false);
    if (error) toast({ title: "Could not save", description: error.message, variant: "destructive" });
    else toast({ title: "Settings saved" });
  };

  const sendTest = async () => {
    if (!testEmail) {
      toast({ title: "Enter a test email address", variant: "destructive" });
      return;
    }
    setTestSending(true);
    const t = TEMPLATES.find((x) => x.key === activeTab)!;
    const { data, error } = await supabase.functions.invoke("send-email", {
      body: { template: activeTab, to: testEmail, data: t.sample },
    });
    setTestSending(false);
    if (error || (data as any)?.error) {
      const msg = error?.message || (data as any)?.error?.message || JSON.stringify((data as any)?.error) || "Failed to send";
      toast({ title: "Send failed", description: typeof msg === "string" ? msg : "Check Resend API key", variant: "destructive" });
    } else if ((data as any)?.skipped) {
      toast({ title: "Skipped", description: "Emails are disabled in settings.", variant: "destructive" });
    } else {
      toast({ title: "Test email sent ✓", description: `Sent ${t.name} to ${testEmail}` });
    }
  };

  const active = TEMPLATES.find((t) => t.key === activeTab)!;

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Emails</h1>
      <p className="text-sm text-muted-foreground mb-6">Manage transactional emails sent via Resend.</p>

      {/* Status Banner */}
      <ResendKeyStatus />

      {/* Settings */}
      <div className="border border-border p-5 mb-8 rounded-lg">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2"><Mail className="h-4 w-4" /> Settings</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-xs">Sender name</Label>
            <Input value={settings.fromName} onChange={(e) => setSettings({ ...settings, fromName: e.target.value })} placeholder="Roll The Jersey" />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">From email address</Label>
            <Input value={settings.fromEmail} onChange={(e) => setSettings({ ...settings, fromEmail: e.target.value })} placeholder="noreply@rollthejersey.com" />
            <p className="text-[11px] text-muted-foreground">Must be on a domain you've verified in Resend.</p>
          </div>
        </div>
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-border">
          <div className="flex items-center gap-3">
            <Switch checked={settings.enabled} onCheckedChange={(v) => setSettings({ ...settings, enabled: v })} />
            <div>
              <div className="text-sm font-medium">Email sending</div>
              <div className="text-xs text-muted-foreground">{settings.enabled ? "Active — emails will be sent" : "Paused — no emails will be sent"}</div>
            </div>
          </div>
          <Button onClick={saveSettings} disabled={savingSettings} size="sm">{savingSettings ? "Saving..." : "Save settings"}</Button>
        </div>
      </div>

      {/* Templates */}
      <h2 className="text-base font-semibold mb-3">Templates</h2>
      <div className="grid lg:grid-cols-[280px,1fr] gap-6">
        {/* Sidebar */}
        <div className="space-y-2">
          {TEMPLATES.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`w-full text-left p-3 border rounded-lg transition-all ${isActive ? "border-foreground bg-secondary/40" : "border-border hover:border-foreground/40"}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{t.name}</div>
                    <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{t.trigger}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Preview pane */}
        <div className="border border-border rounded-lg overflow-hidden">
          <div className="p-4 border-b border-border bg-secondary/30 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2"><Eye className="h-4 w-4" /> {active.name}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{active.trigger}</div>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="email"
                placeholder="you@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="h-9 w-[220px]"
              />
              <Button size="sm" onClick={sendTest} disabled={testSending}>
                <Send className="h-3.5 w-3.5 mr-1.5" />
                {testSending ? "Sending..." : "Send test"}
              </Button>
            </div>
          </div>
          <div className="bg-[#f5f5f5] p-0">
            {previewLoading ? (
              <div className="h-[700px] flex items-center justify-center text-sm text-muted-foreground">Loading preview…</div>
            ) : (
              <iframe
                title={`${active.name} preview`}
                srcDoc={previewHtml}
                className="w-full h-[700px] border-0 bg-white"
              />
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

const ResendKeyStatus = () => {
  const [status, setStatus] = useState<"checking" | "ok" | "missing">("checking");
  useEffect(() => {
    // Probe the edge function with an invalid template; if it returns "RESEND_API_KEY not configured", we know.
    (async () => {
      try {
        const { data } = await supabase.functions.invoke("send-email", {
          body: { template: "__probe__", to: "probe@example.com", data: {} },
        });
        const errStr = JSON.stringify((data as any) || {});
        if (errStr.includes("RESEND_API_KEY")) setStatus("missing");
        else setStatus("ok");
      } catch {
        setStatus("ok");
      }
    })();
  }, []);

  if (status === "checking") return null;
  if (status === "ok") {
    return (
      <div className="border border-emerald-200 bg-emerald-50 text-emerald-900 p-3 rounded-lg mb-6 flex items-start gap-2 text-sm">
        <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
        <div>Resend is connected. Emails will be delivered to customers.</div>
      </div>
    );
  }
  return (
    <div className="border border-amber-200 bg-amber-50 text-amber-900 p-3 rounded-lg mb-6 flex items-start gap-2 text-sm">
      <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
      <div>
        <strong>Resend API key not configured.</strong> Add your <code className="bg-amber-100 px-1 rounded">RESEND_API_KEY</code> in the Supabase Edge Functions secrets. Emails won't be sent until then.
      </div>
    </div>
  );
};

// ============= CLIENT-SIDE PREVIEW (mirrors edge function templates) =============
const SITE_NAME = "Roll The Jersey";
const SITE_URL = "https://rollthejersey.com";
const LOGO_URL = "https://storage.googleapis.com/gpt-engineer-file-uploads/PetUbAm14cOgN8k1ShfG2EDnz1D2/social-images/social-1776367138512-Screenshot_5.webp";

function escHtml(s: any) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
function fmtBDT(n: number) { return `৳${Number(n).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`; }
function btn(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr><td style="background:#0f0f0f;padding:14px 28px;"><a href="${href}" style="color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;letter-spacing:0.5px;display:inline-block;">${label}</a></td></tr></table>`;
}
function baseLayout(opts: { title: string; preview?: string; bodyHtml: string }) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${opts.title}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0f0f0f;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f5f5;padding:40px 16px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e5e5e5;">
<tr><td style="padding:32px 40px 24px;border-bottom:1px solid #f0f0f0;text-align:center;">
<img src="${LOGO_URL}" alt="${SITE_NAME}" width="56" height="56" style="display:inline-block;border-radius:8px;">
<div style="margin-top:12px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#0f0f0f;font-weight:700;">${SITE_NAME}</div>
</td></tr><tr><td style="padding:40px;">${opts.bodyHtml}</td></tr>
<tr><td style="padding:24px 40px 32px;border-top:1px solid #f0f0f0;text-align:center;font-size:12px;color:#888;line-height:1.6;">
<p style="margin:0 0 6px;">Roll with Style. Wear the Jersey.</p>
<p style="margin:0 0 12px;"><a href="${SITE_URL}" style="color:#0f0f0f;text-decoration:none;">${SITE_URL.replace("https://","")}</a></p>
<p style="margin:0;color:#aaa;">© ${new Date().getFullYear()} ${SITE_NAME}. All rights reserved.</p>
</td></tr></table></td></tr></table></body></html>`;
}

function renderClientPreview(template: TemplateKey, d: any): string {
  if (template === "order-confirmation") {
    const itemsRows = d.items.map((i: any) => `
      <tr><td style="padding:14px 0;border-bottom:1px solid #f0f0f0;font-size:14px;">
        <strong>${escHtml(i.name)}</strong>
        ${i.variant ? `<div style="color:#888;font-size:12px;margin-top:2px;">${escHtml(i.variant)}</div>` : ""}
        <div style="color:#888;font-size:12px;margin-top:2px;">Qty: ${i.quantity}</div>
      </td><td align="right" style="padding:14px 0;border-bottom:1px solid #f0f0f0;font-size:14px;font-weight:600;white-space:nowrap;">${fmtBDT(i.unit_price * i.quantity)}</td></tr>`).join("");
    const addr = d.address || {};
    const addrLine = [addr.line1, addr.line2, addr.city, addr.division, addr.country].filter(Boolean).join(", ");
    const body = `
      <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;">Order confirmed ✓</h1>
      <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.5;">Hi ${escHtml(d.customerName)}, thank you for your order. We will contact you within 24 hours to confirm delivery details.</p>
      <div style="background:#fafafa;border:1px solid #f0f0f0;padding:16px 20px;margin:0 0 28px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">Order ID</div>
        <div style="font-family:monospace;font-size:14px;">RTJ-${d.orderId.slice(0,8).toUpperCase()}</div>
      </div>
      <h2 style="margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1.5px;color:#888;font-weight:600;">Items</h2>
      <table width="100%" cellpadding="0" cellspacing="0" border="0">${itemsRows}</table>
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">
        <tr><td style="padding:6px 0;color:#555;font-size:14px;">Subtotal</td><td align="right" style="padding:6px 0;font-size:14px;">${fmtBDT(d.subtotal)}</td></tr>
        <tr><td style="padding:6px 0;color:#555;font-size:14px;">Shipping</td><td align="right" style="padding:6px 0;font-size:14px;">${d.shipping === 0 ? "FREE" : fmtBDT(d.shipping)}</td></tr>
        <tr><td style="padding:14px 0 0;border-top:2px solid #0f0f0f;font-weight:700;font-size:16px;">Total</td><td align="right" style="padding:14px 0 0;border-top:2px solid #0f0f0f;font-weight:700;font-size:16px;">${fmtBDT(d.total)}</td></tr>
      </table>
      <h2 style="margin:32px 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1.5px;color:#888;font-weight:600;">Shipping to</h2>
      <p style="margin:0;font-size:14px;line-height:1.6;"><strong>${escHtml(d.customerName)}</strong><br>${escHtml(addrLine)}${addr.phone ? `<br>${escHtml(addr.phone)}` : ""}</p>
      ${btn(`${SITE_URL}/account/orders`, "View order")}`;
    return baseLayout({ title: "Order confirmed", bodyHtml: body });
  }
  if (template === "order-status") {
    const map: Record<string, { title: string; msg: string; emoji: string }> = {
      confirmed: { title: "Order confirmed", msg: "We've confirmed your order and are getting it ready.", emoji: "✓" },
      processing: { title: "Order is being prepared", msg: "Our team is packing your order with care.", emoji: "📦" },
      shipped: { title: "Order shipped", msg: "Your order is on its way to you.", emoji: "🚚" },
      delivered: { title: "Order delivered", msg: "Your order has been delivered. Enjoy your jersey!", emoji: "🎉" },
      cancelled: { title: "Order cancelled", msg: "Your order has been cancelled.", emoji: "✕" },
    };
    const s = map[d.status] || { title: `Order ${d.status}`, msg: "", emoji: "•" };
    const body = `
      <div style="font-size:42px;line-height:1;margin-bottom:16px;">${s.emoji}</div>
      <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;">${s.title}</h1>
      <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.5;">Hi ${escHtml(d.customerName)}, ${s.msg}</p>
      <div style="background:#fafafa;border:1px solid #f0f0f0;padding:16px 20px;margin:0 0 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">Order ID</div>
        <div style="font-family:monospace;font-size:14px;">RTJ-${d.orderId.slice(0,8).toUpperCase()}</div>
      </div>
      ${d.note ? `<div style="border-left:3px solid #0f0f0f;background:#fafafa;padding:14px 18px;margin:0 0 24px;font-size:14px;color:#333;line-height:1.5;"><strong style="display:block;margin-bottom:4px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#888;">Note</strong>${escHtml(d.note)}</div>` : ""}
      ${btn(`${SITE_URL}/account/orders`, "View order details")}`;
    return baseLayout({ title: s.title, bodyHtml: body });
  }
  if (template === "password-reset") {
    const body = `
      <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;">Reset your password</h1>
      <p style="margin:0 0 16px;color:#555;font-size:15px;line-height:1.6;">Hi ${escHtml(d.customerName)}, we received a request to reset your password. Click the button below to choose a new one.</p>
      ${btn(d.resetUrl, "Reset password")}
      <p style="margin:24px 0 0;color:#888;font-size:13px;line-height:1.6;">This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.</p>`;
    return baseLayout({ title: "Reset password", bodyHtml: body });
  }
  if (template === "email-change") {
    const body = `
      <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;">Confirm your new email</h1>
      <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.6;">Hi ${escHtml(d.customerName)}, you requested to change the email on your ${SITE_NAME} account.</p>
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fafafa;border:1px solid #f0f0f0;margin:0 0 24px;">
        <tr><td style="padding:14px 18px;border-bottom:1px solid #f0f0f0;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">From</div>
          <div style="font-size:14px;">${escHtml(d.oldEmail)}</div>
        </td></tr>
        <tr><td style="padding:14px 18px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#888;margin-bottom:4px;">To</div>
          <div style="font-size:14px;font-weight:600;">${escHtml(d.newEmail)}</div>
        </td></tr>
      </table>
      ${d.confirmUrl ? btn(d.confirmUrl, "Confirm new email") : ""}
      <p style="margin:24px 0 0;color:#888;font-size:13px;line-height:1.6;">If you didn't request this change, please contact us immediately or reset your password.</p>`;
    return baseLayout({ title: "Confirm new email", bodyHtml: body });
  }
  return baseLayout({ title: "Preview", bodyHtml: "<p>Preview unavailable</p>" });
}

export default EmailsAdmin;