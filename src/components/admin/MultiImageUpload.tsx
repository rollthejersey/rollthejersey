import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import ImageUpload from "./ImageUpload";
import { Plus, Trash2, GripVertical, Loader2, Upload } from "lucide-react";

interface MultiImageUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  bucket?: string;
  folder?: string;
}

const SUPABASE_URL = "https://efubffrsnjeiqttqxlfd.supabase.co";

const MultiImageUpload = ({ value, onChange, bucket = "media", folder = "products" }: MultiImageUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const multiRef = useRef<HTMLInputElement>(null);

  const addImage = () => onChange([...value, ""]);

  const updateImage = (i: number, url: string) => {
    const imgs = [...value];
    imgs[i] = url;
    onChange(imgs);
  };

  const removeImage = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  const handleBulkUpload = async (files: FileList) => {
    setUploading(true);
    const newUrls: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const ext = file.name.split(".").pop() ?? "webp";
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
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
    const imgs = [...value];
    const [moved] = imgs.splice(dragIdx, 1);
    imgs.splice(i, 0, moved);
    onChange(imgs);
    setDragIdx(i);
  };
  const handleDragEnd = () => setDragIdx(null);

  return (
    <div className="space-y-3">
      {/* Bulk upload button */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => multiRef.current?.click()}
          disabled={uploading}
          aria-label="Upload multiple images"
        >
          {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
          {uploading ? "Uploading..." : "Upload Multiple"}
        </Button>
        <Button type="button" variant="outline" onClick={addImage} aria-label="Add image slot">
          <Plus className="h-4 w-4 mr-2" />Add Image
        </Button>
        <input
          ref={multiRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => { if (e.target.files?.length) handleBulkUpload(e.target.files); e.target.value = ""; }}
          aria-hidden="true"
        />
      </div>

      {/* Individual image slots */}
      {value.map((img, i) => (
        <div
          key={i}
          className="flex items-start gap-2 transition-transform duration-200"
          draggable
          onDragStart={() => handleDragStart(i)}
          onDragOver={(e) => handleDragOver(e, i)}
          onDragEnd={handleDragEnd}
        >
          <div className="pt-9 cursor-grab active:cursor-grabbing" aria-label="Drag to reorder">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <ImageUpload value={img} onChange={(val) => updateImage(i, val)} label={`Image ${i + 1}`} bucket={bucket} folder={folder} />
          </div>
          <Button variant="ghost" size="icon" onClick={() => removeImage(i)} className="mt-8" aria-label={`Remove image ${i + 1}`}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}

      {value.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border">
          No images yet. Click "Upload Multiple" or "Add Image" to get started.
        </p>
      )}
    </div>
  );
};

export default MultiImageUpload;
