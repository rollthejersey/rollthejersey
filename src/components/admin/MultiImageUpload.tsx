import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import ImageUpload from "./ImageUpload";
import { Plus, Trash2, GripVertical } from "lucide-react";

type AspectMode = "free" | "square" | "rectangle" | "portrait";

interface MultiImageUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  bucket?: string;
  folder?: string;
  /** Suggested initial aspect ratio applied to all images (unified cropper). */
  suggestedAspect?: AspectMode;
}

const MultiImageUpload = ({ value, onChange, bucket = "media", folder = "products", suggestedAspect = "free" }: MultiImageUploadProps) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  // Unified cropper: a single aspect mode shared by every image slot.
  const [aspectMode, setAspectMode] = useState<AspectMode>(suggestedAspect);

  const addImage = () => onChange([...value, ""]);

  const updateImage = (i: number, url: string) => {
    const imgs = [...value];
    imgs[i] = url;
    onChange(imgs);
  };

  const removeImage = (i: number) => onChange(value.filter((_, idx) => idx !== i));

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
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={addImage} aria-label="Add image slot">
          <Plus className="h-4 w-4 mr-2" />{value.filter(Boolean).length > 0 ? "Upload More" : "Add Image"}
        </Button>
      </div>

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
            <ImageUpload
              value={img}
              onChange={(val) => updateImage(i, val)}
              label={`Image ${i + 1}`}
              bucket={bucket}
              folder={folder}
              suggestedAspect={suggestedAspect}
              aspectMode={aspectMode}
              onAspectModeChange={setAspectMode}
            />
          </div>
          <Button variant="ghost" size="icon" onClick={() => removeImage(i)} className="mt-8" aria-label={`Remove image ${i + 1}`}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}

      {value.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border">
          No images yet. Click "Add Image" to get started.
        </p>
      )}
    </div>
  );
};

export default MultiImageUpload;
