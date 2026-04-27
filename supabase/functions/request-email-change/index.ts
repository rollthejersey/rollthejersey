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

    // Verify caller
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
    const currentEmail = (claims.claims as any).email as string | undefined;

    if (currentEmail && currentEmail.toLowerCase() === newEmail.toLowerCase()) {
      return new Response(JSON.stringify({ error: "New email must be different from current email" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Check if newEmail is already in use by another auth user
    const { data: existingByEmail } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    // listUsers doesn't support filter — instead try generateLink to detect.
    // Simpler: attempt the update later; for early validation, fetch all users (small projects) is wasteful.
    // We'll let updateUserById fail with a clear error at verify step instead.

    // Generate OTP
    const otp = generateOtp();
    const codeHash = await sha256Hex(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min

    // Invalidate previous unconsumed OTPs for this user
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