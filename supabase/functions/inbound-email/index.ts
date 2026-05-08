// Resend Inbound Email webhook receiver.
// Configure this URL in Resend → Webhooks (event: email.inbound):
//   https://efubffrsnjeiqttqxlfd.supabase.co/functions/v1/inbound-email
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, svix-id, svix-timestamp, svix-signature",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function pickEmail(addr: any): { email: string; name?: string } {
  if (!addr) return { email: "" };
  if (typeof addr === "string") return { email: addr };
  if (Array.isArray(addr)) return pickEmail(addr[0]);
  if (typeof addr === "object") return { email: addr.email || addr.address || "", name: addr.name };
  return { email: String(addr) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Optional but strongly recommended: verify the Resend/Svix webhook
    // signature so random callers can't inject fake email rows. If the secret
    // is configured, signature is mandatory; if not, we still accept but log.
    const svixSecret = Deno.env.get("RESEND_WEBHOOK_SECRET") || Deno.env.get("SVIX_WEBHOOK_SECRET");
    const rawBody = await req.text();
    if (!svixSecret) {
      // Refuse to operate without a configured signing secret. Without this
      // guard, anyone on the internet could POST fake inbound emails into the
      // admin inbox.
      console.error("inbound-email: RESEND_WEBHOOK_SECRET / SVIX_WEBHOOK_SECRET is not configured");
      return new Response(JSON.stringify({ error: "Webhook signing secret not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    {
      const svixId = req.headers.get("svix-id");
      const svixTs = req.headers.get("svix-timestamp");
      const svixSig = req.headers.get("svix-signature");
      if (!svixId || !svixTs || !svixSig) {
        return new Response(JSON.stringify({ error: "Missing signature" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      try {
        const secretBytes = svixSecret.startsWith("whsec_")
          ? Uint8Array.from(atob(svixSecret.slice(6)), (c) => c.charCodeAt(0))
          : new TextEncoder().encode(svixSecret);
        const key = await crypto.subtle.importKey(
          "raw", secretBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
        );
        const toSign = new TextEncoder().encode(`${svixId}.${svixTs}.${rawBody}`);
        const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, toSign));
        const expected = btoa(String.fromCharCode(...sig));
        const provided = svixSig.split(" ").map((s) => s.split(",")[1]).filter(Boolean);
        const ok = provided.some((p) => p === expected);
        if (!ok) {
          return new Response(JSON.stringify({ error: "Invalid signature" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } catch (e) {
        console.error("svix verify failed", e);
        return new Response(JSON.stringify({ error: "Signature verification failed" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }
    const payload = JSON.parse(rawBody);
    // Resend inbound shape: { type: "email.inbound", data: { from, to, subject, text, html, headers, message_id, in_reply_to, ... } }
    const data = payload?.data || payload;

    const from = pickEmail(data.from);
    const to = pickEmail(data.to);
    const subject: string = data.subject || "(no subject)";
    const text: string = data.text || "";
    const html: string = data.html || "";
    const messageId: string | null = data.message_id || data.messageId || data.headers?.["message-id"] || null;
    const inReplyTo: string | null = data.in_reply_to || data.inReplyTo || data.headers?.["in-reply-to"] || null;

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Try to thread by in_reply_to → existing message_id
    let threadId: string | null = null;
    if (inReplyTo) {
      const { data: parent } = await supabase
        .from("emails")
        .select("thread_id")
        .eq("message_id", inReplyTo)
        .maybeSingle();
      if (parent?.thread_id) threadId = parent.thread_id;
    }
    // Fallback: thread by sender + normalized subject
    if (!threadId && from.email) {
      const normSubject = subject.replace(/^\s*(re|fwd?):\s*/i, "").trim().toLowerCase();
      if (normSubject) {
        const { data: prior } = await supabase
          .from("emails")
          .select("thread_id, subject")
          .eq("from_email", from.email)
          .order("created_at", { ascending: false })
          .limit(10);
        const match = prior?.find((p: any) =>
          (p.subject || "").replace(/^\s*(re|fwd?):\s*/i, "").trim().toLowerCase() === normSubject,
        );
        if (match?.thread_id) threadId = match.thread_id;
      }
    }

    const insertRow: any = {
      direction: "inbound",
      from_email: from.email,
      from_name: from.name || null,
      to_email: to.email,
      subject,
      text_body: text,
      html_body: html,
      message_id: messageId,
      in_reply_to: inReplyTo,
      raw: payload,
      status: "unread",
    };
    if (threadId) insertRow.thread_id = threadId;

    const { error } = await supabase.from("emails").insert(insertRow);
    if (error) throw error;

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("inbound-email error", e);
    return new Response(JSON.stringify({ error: e?.message || "failed" }), {
      status: 200, // return 200 so Resend doesn't keep retrying on bad payloads
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});