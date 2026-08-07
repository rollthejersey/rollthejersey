import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type LazyEffect = "none" | "fade" | "blur" | "zoom" | "fade-up";

export interface ImageSettings {
  lazy_loading_enabled: boolean;
  effect: LazyEffect;
  duration_ms: number;
  easing: string;
  placeholder_color: string;
  blur_amount: number;
  compression_quality: number;
  max_dimension: number;
  target_kb: number;
  auto_compress_uploads: boolean;
}

export const DEFAULT_IMAGE_SETTINGS: ImageSettings = {
  lazy_loading_enabled: true,
  effect: "fade",
  duration_ms: 500,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  placeholder_color: "#f5f5f5",
  blur_amount: 12,
  compression_quality: 82,
  max_dimension: 1600,
  target_kb: 500,
  auto_compress_uploads: true,
};

/** Cached snapshot so non-React helpers (upload compressors) can read settings. */
let cachedSettings: ImageSettings = DEFAULT_IMAGE_SETTINGS;
export const getCachedImageSettings = () => cachedSettings;

export async function fetchImageSettings(): Promise<ImageSettings> {
  const { data } = await supabase
    .from("image_optimization" as any)
    .select("*")
    .limit(1)
    .maybeSingle();
  cachedSettings = { ...DEFAULT_IMAGE_SETTINGS, ...((data as any) ?? {}) };
  return cachedSettings;
}

export const useImageSettings = () =>
  useQuery({
    queryKey: ["image-optimization"],
    queryFn: fetchImageSettings,
    staleTime: 10 * 60 * 1000,
    placeholderData: DEFAULT_IMAGE_SETTINGS,
  });