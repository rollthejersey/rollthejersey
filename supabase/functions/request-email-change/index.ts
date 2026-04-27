import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return (arr[0] % 1000000).toString().padStart(6, "0");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { newEmail } = await req.json();
    if (!newEmail || typeof newEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return new Response(JSON.stringify({ error: "Valid email required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify caller via the user's JWT
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;
    const currentEmail = userData.user.email;

    if (currentEmail && currentEmail.toLowerCase() === newEmail.toLowerCase()) {
      return new Response(JSON.stringify({ error: "New email must be different from current email" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Enforce 10-minute cooldown between OTP requests per user
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { data: recent } = await admin
      .from("email_change_otps")
      .select("created_at")
      .eq("user_id", userId)
      .gte("created_at", tenMinAgo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recent) {
      const elapsedMs = Date.now() - new Date(recent.created_at).getTime();
      const remainingSec = Math.max(1, Math.ceil((10 * 60 * 1000 - elapsedMs) / 1000));
      return new Response(
        JSON.stringify({
          error: `Please wait before requesting another code.`,
          retryAfterSeconds: remainingSec,
        }),
        // Return 200 so supabase-js doesn't log this as a runtime error.
        // The cooldown is expected business logic; the UI reads `error` +
        // `retryAfterSeconds` from the body and shows a friendly toast.
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Generate OTP
    const otp = generateOtp();
    const codeHash = await sha256Hex(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min

    // Invalidate previous unconsumed OTPs for this user (defensive — should be none after cooldown check)
    await admin
      .from("email_change_otps")
      .update({ consumed_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("consumed_at", null);

    const { error: insertErr } = await admin.from("email_change_otps").insert({
      user_id: userId,
      new_email: newEmail.toLowerCase(),
      code_hash: codeHash,
      expires_at: expiresAt,
    });
    if (insertErr) {
      console.error("Failed to create OTP:", insertErr);
      return new Response(JSON.stringify({ error: "Failed to create OTP" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Look up customer name
    let customerName = "";
    try {
      const { data: profile } = await admin
        .from("profiles").select("full_name").eq("user_id", userId).maybeSingle();
      customerName = profile?.full_name || "";
    } catch (_) { /* ignore */ }

    // Send branded OTP email to the NEW address via send-email
    await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ANON_KEY}`,
      },
      body: JSON.stringify({
        template: "email-change",
        to: newEmail,
        data: {
          customerName,
          oldEmail: currentEmail || "",
          newEmail,
          otp,
        },
      }),
    });

    return new Response(JSON.stringify({ success: true, expiresInMinutes: 10 }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("request-email-change error:", err);
    return new Response(JSON.stringify({ error: err.message || "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});