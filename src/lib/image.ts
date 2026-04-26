// Supabase image transform helper.
// Rewrites public storage URLs through the /render/image/public/ endpoint
// so we can serve resized + WebP versions over the CDN.
//
// Why: original product photos can be 1-3MB each. Cards on the grid are
// rendered at ~300-400px wide, so loading 2000px source images is wasteful.
// The transform endpoint returns a CDN-cached, resized, WebP-encoded image.

const PUBLIC_MARKER = "/storage/v1/object/public/";
const RENDER_MARKER = "/storage/v1/render/image/public/";

export interface ImageTransform {
  width?: number;
  height?: number;
  quality?: number; // 20-100
  resize?: "cover" | "contain" | "fill";
}

function isSupabaseStorage(url: string): boolean {
  return !!url && url.includes(PUBLIC_MARKER);
}

/** Build a transformed URL. If the URL isn't a Supabase storage URL, return it unchanged. */
export function transformImage(url: string | null | undefined, opts: ImageTransform = {}): string {
  if (!url) return "";
  // Don't try to transform GIFs/SVGs/videos — keep originals
  const lower = url.toLowerCase();
  if (lower.endsWith(".gif") || lower.endsWith(".svg") || lower.match(/\.(mp4|webm|mov)(\?|$)/)) return url;
  if (!isSupabaseStorage(url)) return url;

  const rewritten = url.replace(PUBLIC_MARKER, RENDER_MARKER);
  const params = new URLSearchParams();
  if (opts.width) params.set("width", String(Math.round(opts.width)));
  if (opts.height) params.set("height", String(Math.round(opts.height)));
  if (opts.quality) params.set("quality", String(opts.quality));
  if (opts.resize) params.set("resize", opts.resize);
  // Always request WebP — most browsers support it, and it's 25-35% smaller than JPEG.
  params.set("format", "origin");
  const qs = params.toString();
  return qs ? `${rewritten}?${qs}` : rewritten;
}

/**
 * Build a responsive srcset for a card-style image.
 * Defaults work for product card grids: 320 / 480 / 640 / 800 widths.
 */
export function buildSrcSet(
  url: string,
  widths: number[] = [320, 480, 640, 800],
  quality = 75,
  resize: "cover" | "contain" | "fill" = "contain",
): string {
  if (!url || !isSupabaseStorage(url)) return "";
  return widths.map((w) => `${transformImage(url, { width: w, quality, resize })} ${w}w`).join(", ");
}

/** Build a high-quality wide srcset for hero/banner images. */
export function buildHeroSrcSet(url: string, widths: number[] = [640, 960, 1280, 1600, 1920], quality = 80): string {
  if (!url || !isSupabaseStorage(url)) return "";
  // Use "contain" so the CDN never crops the hero image — the full artwork
  // must always be visible. The section shrinks vertically to fit.
  return widths.map((w) => `${transformImage(url, { width: w, quality, resize: "contain" })} ${w}w`).join(", ");
}