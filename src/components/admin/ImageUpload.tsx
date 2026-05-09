import { useState, useCallback, useRef } from "react";
import Cropper from "react-easy-crop";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, X, Crop, Square, RectangleHorizontal, Move, Loader2, SkipForward } from "lucide-react";
import { compressImage } from "@/lib/compressImage";

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  bucket?: string;
  folder?: string;
  /** Initial / suggested aspect ratio. Defaults to "free". */
  suggestedAspect?: AspectMode;
  /** Optional controlled aspect mode (lift state to parent for unified cropping). */
  aspectMode?: AspectMode;
  onAspectModeChange?: (m: AspectMode) => void;
}

type AspectMode = "free" | "square" | "rectangle" | "portrait";

const SUPABASE_URL = "https://efubffrsnjeiqttqxlfd.supabase.co";

/**
 * Extract bucket + path from a Supabase public storage URL.
 * Returns null if the URL isn't a Supabase storage URL we manage.
 */
function parseStoragePath(url: string): { bucket: string; path: string } | null {
  if (!url || !url.startsWith(SUPABASE_URL)) return null;
  const marker = "/storage/v1/object/public/";
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rest = url.slice(idx + marker.length);
  const slash = rest.indexOf("/");
  if (slash === -1) return null;
  return { bucket: rest.slice(0, slash), path: rest.slice(slash + 1) };
}

async function deleteFromStorage(url: string) {
  const parsed = parseStoragePath(url);
  if (!parsed) return;
  await supabase.storage.from(parsed.bucket).remove([parsed.path]);
}

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", reject);
    img.setAttribute("crossOrigin", "anonymous");
    img.src = url;
  });

async function getCroppedImg(imageSrc: string, pixelCrop: { x: number; y: number; width: number; height: number }): Promise<Blob> {
  const image = await createImage(imageSrc);
  // Cap output longest edge at 1600px so large source photos don't produce huge
  // multi-MB crops. Card/hero images render well below this.
  const MAX = 1600;
  const longest = Math.max(pixelCrop.width, pixelCrop.height);
  const scale = longest > MAX ? MAX / longest : 1;
  const outW = Math.round(pixelCrop.width * scale);
  const outH = Math.round(pixelCrop.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, outW, outH);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/webp", 0.82));
}

async function uploadToSupabase(file: Blob | File, bucket: string, folder: string): Promise<string> {
  const ext = file instanceof File ? file.name.split(".").pop() ?? "webp" : "webp";
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(fileName, file, {
    // 1 year cache — files have unique random names so they're effectively immutable.
    cacheControl: "31536000",
    upsert: false,
    contentType: file instanceof File ? file.type : "image/webp",
  });
  if (error) throw error;
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${fileName}`;
}

const ImageUpload = ({
  value,
  onChange,
  label,
  bucket = "media",
  folder = "uploads",
  suggestedAspect = "free",
  aspectMode: aspectModeProp,
  onAspectModeChange,
}: ImageUploadProps) => {
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [aspectModeInternal, setAspectModeInternal] = useState<AspectMode>(suggestedAspect);
  const aspectMode = aspectModeProp ?? aspectModeInternal;
  const setAspectMode = (m: AspectMode) => {
    if (onAspectModeChange) onAspectModeChange(m);
    else setAspectModeInternal(m);
  };
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const aspect =
    aspectMode === "square" ? 1
    : aspectMode === "rectangle" ? 16 / 9
    : aspectMode === "portrait" ? 3 / 4
    : undefined;

  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
      setCropFile(file);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = () => setIsDragOver(false);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const handleSaveCrop = async () => {
    if (!croppedAreaPixels || !cropSrc) return;
    setUploading(true);
    const oldUrl = value;
    try {
      const croppedBlob = await getCroppedImg(cropSrc, croppedAreaPixels);
      const publicUrl = await uploadToSupabase(croppedBlob, bucket, folder);
      onChange(publicUrl);
      if (oldUrl && oldUrl !== publicUrl) await deleteFromStorage(oldUrl);
      setCropOpen(false);
      setCropSrc("");
      setCropFile(null);
    } catch (err: any) {
      console.error("Upload failed:", err);
      onChange(cropSrc);
      setCropOpen(false);
      setCropSrc("");
      setCropFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleSkipCrop = async () => {
    if (!cropFile) return;
    setUploading(true);
    const oldUrl = value;
    try {
      const compressed = await compressImage(cropFile);
      const publicUrl = await uploadToSupabase(compressed, bucket, folder);
      onChange(publicUrl);
      if (oldUrl && oldUrl !== publicUrl) await deleteFromStorage(oldUrl);
      setCropOpen(false);
      setCropSrc("");
      setCropFile(null);
    } catch (err: any) {
      console.error("Skip crop upload failed:", err);
    } finally {
      setUploading(false);
    }
  };

  const openCropExisting = () => {
    if (value) {
      setCropSrc(value);
      setCropFile(null);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropOpen(true);
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-sm font-medium">{label}</label>}

      {/* URL input */}
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Upload image or paste URL"
          className="flex-1"
          aria-label={label ? `${label} URL` : "Image URL"}
        />
        {value && (
          <>
            <Button type="button" variant="outline" size="icon" onClick={openCropExisting} title="Crop" aria-label="Crop image">
              <Crop className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="icon" onClick={async () => { const old = value; onChange(""); await deleteFromStorage(old); }} title="Remove image" aria-label="Remove image">
              <X className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Upload image area"
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        className={`border-2 border-dashed rounded-none p-4 text-center cursor-pointer transition-colors duration-200 ${
          isDragOver ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/50"
        }`}
      >
        {uploading ? (
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Uploading...</p>
          </div>
        ) : (
          <>
            <Upload className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Drag & drop an image here, or click to browse</p>
          </>
        )}
        <input ref={inputRef} type="file" accept="image/*" onChange={handleFileInput} className="hidden" aria-hidden="true" />
      </div>

      {/* Preview */}
      {value && (
        <div className="relative border border-border">
          <img
            src={value}
            alt="Preview"
            className="w-full max-h-40 object-contain"
            loading="lazy"
            style={{ backgroundImage: 'repeating-conic-gradient(hsl(var(--muted)) 0% 25%, transparent 0% 50%)', backgroundSize: '16px 16px' }}
          />
        </div>
      )}

      {/* Crop Dialog */}
      <Dialog open={cropOpen} onOpenChange={setCropOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Crop Image</DialogTitle></DialogHeader>

          {/* Aspect ratio controls */}
          <div className="flex gap-2 mb-2" role="radiogroup" aria-label="Aspect ratio">
            <Button type="button" variant={aspectMode === "free" ? "default" : "outline"} size="sm" onClick={() => setAspectMode("free")} aria-pressed={aspectMode === "free"}>
              <Move className="h-3 w-3 mr-1" />Free
            </Button>
            <Button type="button" variant={aspectMode === "square" ? "default" : "outline"} size="sm" onClick={() => setAspectMode("square")} aria-pressed={aspectMode === "square"}>
              <Square className="h-3 w-3 mr-1" />Square
            </Button>
            <Button type="button" variant={aspectMode === "rectangle" ? "default" : "outline"} size="sm" onClick={() => setAspectMode("rectangle")} aria-pressed={aspectMode === "rectangle"}>
              <RectangleHorizontal className="h-3 w-3 mr-1" />Rectangle
            </Button>
            <Button type="button" variant={aspectMode === "portrait" ? "default" : "outline"} size="sm" onClick={() => setAspectMode("portrait")} aria-pressed={aspectMode === "portrait"} title="3:4 — recommended for product photos">
              <RectangleHorizontal className="h-3 w-3 mr-1 rotate-90" />Portrait 3:4
              {suggestedAspect === "portrait" && aspectMode !== "portrait" && (
                <span className="ml-1 text-[10px] opacity-70">(suggested)</span>
              )}
            </Button>
          </div>

          {/* Cropper */}
          <div className="relative w-full h-[400px] bg-secondary">
            {cropSrc && (
              <Cropper
                image={cropSrc}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            )}
          </div>

          {/* Zoom slider */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1"
              aria-label="Zoom level"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCropOpen(false)}>Cancel</Button>
            {cropFile && (
              <Button type="button" variant="secondary" onClick={handleSkipCrop} disabled={uploading}>
                <SkipForward className="h-4 w-4 mr-1" />Skip Crop
              </Button>
            )}
            <Button type="button" onClick={handleSaveCrop} disabled={uploading}>
              {uploading ? <><Loader2 className="h-4 w-4 mr-1 animate-spin" />Uploading...</> : "Apply & Upload"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ImageUpload;
