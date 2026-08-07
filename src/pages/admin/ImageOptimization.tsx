import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { toast } from "@/hooks/use-toast";
import { compressBlob } from "@/lib/compressImage";
import { DEFAULT_IMAGE_SETTINGS, ImageSettings, fetchImageSettings } from "@/hooks/useImageSettings";
import { Loader2, Zap, ImageIcon, RefreshCw } from "lucide-react";

const BUCKET = "media";

interface StorageImage {
  path: string;
  size: number;
}

const fmt = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(2)} MB` : `${Math.round(b / 1024)} KB`);

const ImageOptimization = () => {
  const [settings, setSettings] = useState<ImageSettings>(DEFAULT_IMAGE_SETTINGS);
  const [rowId, setRowId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [images, setImages] = useState<StorageImage[]>([]);
  const [scanning, setScanning] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, saved: 0, skipped: 0 });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("image_optimization" as any).select("*").limit(1).maybeSingle();
      if (data) {
        setRowId((data as any).id);
        setSettings({ ...DEFAULT_IMAGE_SETTINGS, ...(data as any) });
      }
    })();
  }, []);

  const set = <K extends keyof ImageSettings>(k: K, v: ImageSettings[K]) =>
    setSettings((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    const payload = {
      lazy_loading_enabled: settings.lazy_loading_enabled,
      effect: settings.effect,
      duration_ms: settings.duration_ms,
      easing: settings.easing,
      placeholder_color: settings.placeholder_color,
      blur_amount: settings.blur_amount,
      compression_quality: settings.compression_quality,
      max_dimension: settings.max_dimension,
      target_kb: settings.target_kb,
      auto_compress_uploads: settings.auto_compress_uploads,
    };
    const { error } = rowId
      ? await supabase.from("image_optimization" as any).update(payload).eq("id", rowId)
      : await supabase.from("image_optimization" as any).insert(payload as any);
    setSaving(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    await fetchImageSettings();
    toast({ title: "Settings saved" });
  };

  /** Recursively walk the media bucket and collect image objects. */
  const scan = async () => {
    setScanning(true);
    const found: StorageImage[] = [];
    const walk = async (prefix: string) => {
      const { data, error } = await supabase.storage.from(BUCKET).list(prefix, { limit: 1000 });
      if (error || !data) return;
      for (const entry of data) {
        const full = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (!entry.id) {
          await walk(full);
        } else {
          const type = (entry.metadata as any)?.mimetype ?? "";
          const size = (entry.metadata as any)?.size ?? 0;
          if (type.startsWith("image/") && type !== "image/gif" && type !== "image/svg+xml") {
            found.push({ path: full, size });
          }
        }
      }
    };
    await walk("");
    found.sort((a, b) => b.size - a.size);
    setImages(found);
    setScanning(false);
    toast({ title: `${found.length} images found`, description: `Total ${fmt(found.reduce((s, i) => s + i.size, 0))}` });
  };

  const bulkOptimize = async () => {
    if (!images.length) return;
    setRunning(true);
    setProgress({ done: 0, total: images.length, saved: 0, skipped: 0 });
    let saved = 0;
    let skipped = 0;

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      try {
        const { data: blob, error } = await supabase.storage.from(BUCKET).download(img.path);
        if (error || !blob) throw error;
        const original = new File([blob], img.path.split("/").pop() || "image", { type: blob.type });
        const out = await compressBlob(original, {
          quality: settings.compression_quality,
          maxDimension: settings.max_dimension,
          targetKb: settings.target_kb,
        });
        // Only re-upload when we actually gained something meaningful (>5%).
        if (out.size < original.size * 0.95) {
          const { error: upErr } = await supabase.storage
            .from(BUCKET)
            .upload(img.path, out, { upsert: true, contentType: "image/webp", cacheControl: "31536000" });
          if (upErr) throw upErr;
          saved += original.size - out.size;
        } else {
          skipped++;
        }
      } catch {
        skipped++;
      }
      setProgress({ done: i + 1, total: images.length, saved, skipped });
    }

    setRunning(false);
    toast({ title: "Bulk optimization complete", description: `Saved ${fmt(saved)} across ${images.length - skipped} images.` });
    scan();
  };

  const totalBytes = images.reduce((s, i) => s + i.size, 0);

  return (
    <div className="space-y-10 max-w-4xl">
      <div>
        <h1 className="uppercase tracking-widest">Image Optimization</h1>
        <p className="text-muted-foreground text-base mt-1">
          Control lazy-loading effects across the storefront and compress stored images.
        </p>
      </div>

      {/* Lazy loading */}
      <section className="border border-border p-6 space-y-6">
        <h2 className="uppercase tracking-widest text-base">Lazy Loading</h2>

        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base">Enable lazy loading</Label>
            <p className="text-muted-foreground text-sm">Images load as they scroll into view.</p>
          </div>
          <Switch checked={settings.lazy_loading_enabled} onCheckedChange={(v) => set("lazy_loading_enabled", v)} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Reveal effect</Label>
            <Select value={settings.effect} onValueChange={(v) => set("effect", v as ImageSettings["effect"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fade">Fade</SelectItem>
                <SelectItem value="blur">Blur up</SelectItem>
                <SelectItem value="zoom">Zoom in</SelectItem>
                <SelectItem value="fade-up">Fade up</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Duration: {settings.duration_ms}ms</Label>
            <Slider min={100} max={2000} step={50} value={[settings.duration_ms]} onValueChange={([v]) => set("duration_ms", v)} />
          </div>
          <div className="space-y-2">
            <Label>Easing</Label>
            <Select value={settings.easing} onValueChange={(v) => set("easing", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cubic-bezier(0.22, 1, 0.36, 1)">Smooth (default)</SelectItem>
                <SelectItem value="ease-out">Ease out</SelectItem>
                <SelectItem value="ease-in-out">Ease in-out</SelectItem>
                <SelectItem value="linear">Linear</SelectItem>
                <SelectItem value="cubic-bezier(0.34, 1.56, 0.64, 1)">Bouncy</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Blur amount: {settings.blur_amount}px</Label>
            <Slider min={0} max={40} step={1} value={[settings.blur_amount]} onValueChange={([v]) => set("blur_amount", v)} />
          </div>
          <div className="space-y-2">
            <Label>Placeholder colour</Label>
            <div className="flex gap-2">
              <Input type="color" value={settings.placeholder_color} onChange={(e) => set("placeholder_color", e.target.value)} className="w-16 p-1" />
              <Input value={settings.placeholder_color} onChange={(e) => set("placeholder_color", e.target.value)} />
            </div>
          </div>
        </div>
      </section>

      {/* Compression */}
      <section className="border border-border p-6 space-y-6">
        <h2 className="uppercase tracking-widest text-base">Compression</h2>

        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base">Auto-compress new uploads</Label>
            <p className="text-muted-foreground text-sm">Every uploaded image is converted to WebP before storage.</p>
          </div>
          <Switch checked={settings.auto_compress_uploads} onCheckedChange={(v) => set("auto_compress_uploads", v)} />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>Quality: {settings.compression_quality}</Label>
            <Slider min={40} max={100} step={1} value={[settings.compression_quality]} onValueChange={([v]) => set("compression_quality", v)} />
          </div>
          <div className="space-y-2">
            <Label>Max dimension (px)</Label>
            <Input type="number" value={settings.max_dimension} onChange={(e) => set("max_dimension", Number(e.target.value))} />
          </div>
          <div className="space-y-2">
            <Label>Target size (KB)</Label>
            <Input type="number" value={settings.target_kb} onChange={(e) => set("target_kb", Number(e.target.value))} />
          </div>
        </div>
      </section>

      <Button onClick={save} disabled={saving} className="uppercase tracking-widest">
        {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save settings
      </Button>

      {/* Bulk optimizer */}
      <section className="border border-border p-6 space-y-4">
        <h2 className="uppercase tracking-widest text-base">Bulk Optimizer</h2>
        <p className="text-muted-foreground text-sm">
          Scans the media library, re-encodes each image to WebP at the settings above and replaces the stored file.
          Existing image URLs stay the same. Originals larger than the target only.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={scan} disabled={scanning || running} className="uppercase tracking-widest">
            {scanning ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}Scan library
          </Button>
          <Button onClick={bulkOptimize} disabled={running || !images.length} className="uppercase tracking-widest">
            {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
            Optimize {images.length ? `${images.length} images` : ""}
          </Button>
        </div>

        {!!images.length && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ImageIcon className="h-4 w-4" />
            {images.length} images · {fmt(totalBytes)} stored
          </div>
        )}

        {running && (
          <div className="space-y-2">
            <div className="h-1 bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {progress.done}/{progress.total} processed · {fmt(progress.saved)} saved · {progress.skipped} skipped
            </p>
          </div>
        )}

        {!running && progress.done > 0 && (
          <p className="text-sm">
            Last run: {progress.done} processed, <strong>{fmt(progress.saved)}</strong> saved, {progress.skipped} already optimal.
          </p>
        )}
      </section>
    </div>
  );
};

export default ImageOptimization;