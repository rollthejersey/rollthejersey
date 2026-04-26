import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { email, redirectTo } = await req.json();
    if (!email || typeof email !== "string") {
      return new Response(JSON.stringify({ error: "email required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Generate recovery link (Supabase admin API)
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: redirectTo || "https://rollthejersey.com/reset-password" },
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