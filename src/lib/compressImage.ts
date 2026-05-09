// Client-side image compression. Downscales large uploads and re-encodes them
// to WebP so storage stays small and the CDN can serve them quickly without
// the Pro-only image transform endpoint.
//
// - Skips GIFs (animation) and SVGs (vector) — returned as-is.
// - Caps the longest edge at MAX_DIM and quality at QUALITY.
// - Iteratively lowers quality if the result still exceeds TARGET_BYTES.

const MAX_DIM = 1600;
const QUALITY = 0.82;
const TARGET_BYTES = 500 * 1024; // 500KB target
const MIN_QUALITY = 0.5;

export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

  const dataUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = dataUrl;
  });

  let { width, height } = img;
  const longest = Math.max(width, height);
  if (longest > MAX_DIM) {
    const scale = MAX_DIM / longest;
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, width, height);

  let quality = QUALITY;
  let blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/webp", quality));

  while (blob.size > TARGET_BYTES && quality > MIN_QUALITY) {
    quality -= 0.1;
    blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/webp", quality));
  }

  // If WebP somehow ended up larger than original, keep original.
  if (blob.size >= file.size) return file;

  const newName = file.name.replace(/\.[^.]+$/, "") + ".webp";
  return new File([blob], newName, { type: "image/webp" });
}