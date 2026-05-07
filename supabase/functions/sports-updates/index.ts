import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type SportRow = {
  slug: string;
  api_provider: string;
  api_host: string;
  default_endpoint: string;
  default_params: Record<string, string>;
  enabled: boolean;
};

// Tiny in-memory cache to soften rate limits
const cache = new Map<string, { ts: number; data: unknown }>();
const TTL_MS = 60_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const sportSlug = url.searchParams.get("sport") ?? "";
    // SECURITY: Do NOT honor caller-supplied endpoint overrides — that turned
    // this proxy into an unauthenticated free pass to paid third-party APIs.
    // Only `sport` (selects a row) and a small allowlist of pass-through
    // params (date filters, league filter for fan-out) are accepted.
    const ALLOWED_PARAM_KEYS = new Set([
      "date", "from", "to", "season", "leagues", "league", "team", "live", "next", "last", "timezone",
    ]);
    const extraParams: Record<string, string> = {};
    url.searchParams.forEach((v, k) => {
      if (k === "sport" || k === "endpoint") return;
      if (ALLOWED_PARAM_KEYS.has(k) && v.length <= 100 && /^[A-Za-z0-9,_\-:+. /]*$/.test(v)) {
        extraParams[k] = v;
      }
    });

    if (!sportSlug) {
      return new Response(JSON.stringify({ error: "sport required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: sport, error: sportErr } = await supabase
      .from("sports")
      .select("slug, api_provider, api_host, default_endpoint, default_params, enabled")
      .eq("slug", sportSlug)
      .maybeSingle();

    if (sportErr || !sport || !(sport as SportRow).enabled) {
      return new Response(JSON.stringify({ error: "sport not available" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const s = sport as SportRow;

    const { data: keyRow } = await supabase
      .from("sports_api_keys")
      .select("api_key")
      .eq("provider", s.api_provider)
      .maybeSingle();

    if (!keyRow?.api_key) {
      return new Response(JSON.stringify({ error: "API key not configured" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const endpoint = (s.default_endpoint || "").replace(/^\/+/, "");
    const params = { ...(s.default_params || {}), ...extraParams };

    const apiHeaders = {
      "x-apisports-key": keyRow.api_key,
      "x-rapidapi-key": keyRow.api_key,
      "x-rapidapi-host": s.api_host,
    };

    // Multi-league fan-out for api-football: if `leagues` is a comma list,
    // call the endpoint once per league and merge the `response` arrays.
    const leaguesParam = (params.leagues || "").toString();
    const leagueIds = leaguesParam.includes(",")
      ? leaguesParam.split(",").map((x) => x.trim()).filter(Boolean)
      : [];

    if (s.api_provider === "api-football" && leagueIds.length > 1) {
      const cacheKey = `${s.api_provider}:multi:${endpoint}:${JSON.stringify(params)}`;
      const cached = cache.get(cacheKey);
      if (cached && Date.now() - cached.ts < TTL_MS) {
        return new Response(JSON.stringify(cached.data), {
          headers: { ...corsHeaders, "Content-Type": "application/json", "x-cache": "hit" },
        });
      }
      const { leagues: _omit, ...rest } = params;
      const results = await Promise.all(
        leagueIds.map(async (id) => {
          const sub = new URLSearchParams({ ...rest, league: id }).toString();
          const r = await fetch(`https://${s.api_host}/${endpoint}?${sub}`, { headers: apiHeaders });
          return r.json().catch(() => ({ response: [] }));
        }),
      );
      const merged = {
        get: endpoint,
        parameters: params,
        errors: results.find((r: any) => r?.errors && Object.keys(r.errors).length)?.errors ?? {},
        response: results.flatMap((r: any) => Array.isArray(r?.response) ? r.response : []),
      };
      cache.set(cacheKey, { ts: Date.now(), data: merged });
      return new Response(JSON.stringify(merged), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const qs = new URLSearchParams(params).toString();
    const target = `https://${s.api_host}/${endpoint}${qs ? `?${qs}` : ""}`;

    const cacheKey = `${s.api_provider}:${target}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < TTL_MS) {
      return new Response(JSON.stringify(cached.data), {
        headers: { ...corsHeaders, "Content-Type": "application/json", "x-cache": "hit" },
      });
    }

    const apiRes = await fetch(target, { headers: apiHeaders });
    const json = await apiRes.json();
    cache.set(cacheKey, { ts: Date.now(), data: json });

    return new Response(JSON.stringify(json), {
      status: apiRes.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});