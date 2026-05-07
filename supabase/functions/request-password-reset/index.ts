import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Allow-list of redirect targets. We never trust caller-supplied redirectTo
// verbatim — only matching values are accepted, otherwise we use the default.
const ALLOWED_REDIRECTS = new Set([
  "https://rollthejersey.com/reset-password",
  "https://rollthejersey.lovable.app/reset-password",
]);
const DEFAULT_REDIRECT = "https://rollthejersey.com/reset-password";

// Naive in-memory rate limiter (per cold-start). 5 requests / 10 min per IP
// or per email. Prevents trivial email-bombing abuse. For stronger guarantees
// move this to a DB table.
const rl = new Map<string, number[]>();
function rateLimit(key: string, limit = 5, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const arr = (rl.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) { rl.set(key, arr); return false; }
  arr.push(now); rl.set(key, arr); return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { email, redirectTo } = await req.json();
    if (!email || typeof email !== "string") {
      return new Response(JSON.stringify({ error: "email required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!rateLimit(`ip:${ip}`) || !rateLimit(`email:${email.toLowerCase()}`, 3)) {
      // Always return success to avoid leaking enumeration info, but skip work.
      return new Response(JSON.stringify({ success: true }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const safeRedirect = (typeof redirectTo === "string" && ALLOWED_REDIRECTS.has(redirectTo))
      ? redirectTo
      : DEFAULT_REDIRECT;

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Generate recovery link (Supabase admin API)
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: safeRedirect },
    });

    // Don't leak whether the email exists. Always return success.
    if (linkErr || !linkData?.properties?.action_link) {
      console.log("No reset link generated (user may not exist):", linkErr?.message);
      return new Response(JSON.stringify({ success: true }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resetUrl = linkData.properties.action_link;

    // Look up display name
    let customerName = "";
    try {
      const userId = (linkData as any).user?.id;
      if (userId) {
        const { data: profile } = await admin.from("profiles").select("full_name").eq("user_id", userId).maybeSingle();
        customerName = profile?.full_name || "";
      }
    } catch (_) { /* ignore */ }

    // Send branded email via send-email
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}`,
        "x-internal-secret": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      },
      body: JSON.stringify({
        template: "password-reset",
        to: email,
        data: { customerName, resetUrl },
      }),
    });

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("request-password-reset error:", err);
    // Still return success to avoid leaking info
    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});