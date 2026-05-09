import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, GripVertical, Loader2, Upload, X, Film, Image as ImageIcon } from "lucide-react";
import { compressImage } from "@/lib/compressImage";

interface HeroMediaUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  bucket?: string;
  folder?: string;
}

const SUPABASE_URL = "https://efubffrsnjeiqttqxlfd.supabase.co";

const ACCEPTED_TYPES = "image/*,video/mp4,video/webm,image/gif";

function getMediaType(url: string): "image" | "video" | "gif" {
  const lower = url.toLowerCase();
  if (lower.includes(".gif")) return "gif";
  if (lower.includes(".mp4") || lower.includes(".webm") || lower.includes(".mov")) return "video";
  return "image";
}

const HeroMediaUpload = ({ value, onChange, bucket = "media", folder = "hero" }: HeroMediaUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const multiRef = useRef<HTMLInputElement>(null);

  const removeItem = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  const handleBulkUpload = async (files: FileList) => {
    setUploading(true);
    const newUrls: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) continue;
      // Compress images client-side (skips GIFs/videos automatically).
      const uploadFile = file.type.startsWith("image/") ? await compressImage(file) : file;
      const ext = uploadFile.name.split(".").pop() ?? "webp";
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(fileName, uploadFile, {
        cacheControl: "31536000",
        upsert: false,
        contentType: uploadFile.type,
      });
      if (!error) {
        newUrls.push(`${SUPABASE_URL}/storage/v1/object/public/${bucket}/${fileName}`);
      }
    }
    onChange([...value, ...newUrls]);
    setUploading(false);
  };

  const handleDragStart = (i: number) => setDragIdx(i);
  const handleDragOver = (e: React.DragEvent, i: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === i) return;
    const items = [...value];
    const [moved] = items.splice(dragIdx, 1);
    items.splice(i, 0, moved);
    onChange(items);
    setDragIdx(i);
  };
  const handleDragEnd = () => setDragIdx(null);

  const updateUrl = (i: number, url: string) => {
    const items = [...value];
    items[i] = url;
    onChange(items);
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => multiRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
          {uploading ? "Uploading..." : "Upload Media"}
        </Button>
        <Button type="button" variant="outline" onClick={() => onChange([...value, ""])}>
          <Plus className="h-4 w-4 mr-2" />Add URL
        </Button>
        <input
          ref={multiRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          className="hidden"
          onChange={(e) => { if (e.target.files?.length) handleBulkUpload(e.target.files); e.target.value = ""; }}
        />
      </div>

      <p className="text-xs text-muted-foreground">Supports images, GIFs, and videos (MP4/WebM). No cropping applied — files upload as-is.</p>

      {value.map((url, i) => {
        const type = getMediaType(url);
        return (
          <div
            key={i}
            className="flex items-start gap-2"
            draggable
            onDragStart={() => handleDragStart(i)}
            onDragOver={(e) => handleDragOver(e, i)}
            onDragEnd={handleDragEnd}
          >
            <div className="pt-3 cursor-grab active:cursor-grabbing">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex gap-2 items-center">
                {type === "video" ? <Film className="h-4 w-4 text-muted-foreground shrink-0" /> : <ImageIcon className="h-4 w-4 text-muted-foreground shrink-0" />}
                <Input
                  value={url}
                  onChange={(e) => updateUrl(i, e.target.value)}
                  placeholder="Paste URL or upload above"
                  className="flex-1"
                />
                <Button variant="ghost" size="icon" onClick={() => removeItem(i)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              {url && (
                <div className="border border-border max-h-32 overflow-hidden">
                  {type === "video" ? (
                    <video src={url} className="w-full max-h-32 object-contain" muted controls />
                  ) : (
                    <img src={url} alt={`Slide ${i + 1}`} className="w-full max-h-32 object-contain" loading="lazy" />
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {value.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border">
          No hero media yet. Upload images, GIFs, or videos.
        </p>
      )}
    </div>
  );
};

export default HeroMediaUpload;
