import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const MAX_ATTEMPTS = 5;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { code } = await req.json();
    if (!code || typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return new Response(JSON.stringify({ error: "Invalid code format" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claims.claims.sub;

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Get latest unconsumed OTP for this user
    const { data: otpRow, error: fetchErr } = await admin
      .from("email_change_otps")
      .select("*")
      .eq("user_id", userId)
      .is("consumed_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchErr || !otpRow) {
      return new Response(JSON.stringify({ error: "No active code. Request a new one." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
      await admin.from("email_change_otps").update({ consumed_at: new Date().toISOString() }).eq("id", otpRow.id);
      return new Response(JSON.stringify({ error: "Code has expired. Request a new one." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (otpRow.attempts >= MAX_ATTEMPTS) {
      await admin.from("email_change_otps").update({ consumed_at: new Date().toISOString() }).eq("id", otpRow.id);
      return new Response(JSON.stringify({ error: "Too many attempts. Request a new code." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const codeHash = await sha256Hex(code);
    if (codeHash !== otpRow.code_hash) {
      await admin.from("email_change_otps").update({ attempts: otpRow.attempts + 1 }).eq("id", otpRow.id);
      const remaining = MAX_ATTEMPTS - (otpRow.attempts + 1);
      return new Response(JSON.stringify({ error: `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update the user's email via admin API (bypasses Supabase's default confirmation email)
    const { error: updateErr } = await admin.auth.admin.updateUserById(userId, {
      email: otpRow.new_email,
      email_confirm: true,
    });

    if (updateErr) {
      console.error("updateUserById failed:", updateErr);
      const msg = /already.*registered|already.*exist|duplicate/i.test(updateErr.message)
        ? "That email is already in use by another account."
        : updateErr.message || "Failed to update email";
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Mark OTP as consumed
    await admin.from("email_change_otps").update({ consumed_at: new Date().toISOString() }).eq("id", otpRow.id);

    return new Response(JSON.stringify({ success: true, newEmail: otpRow.new_email }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("verify-email-change error:", err);
    return new Response(JSON.stringify({ error: err.message || "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});