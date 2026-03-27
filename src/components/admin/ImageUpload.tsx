import { useState, useCallback, useRef } from "react";
import Cropper from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, X, Crop, Square, RectangleHorizontal, Move } from "lucide-react";

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

type AspectMode = "free" | "square" | "rectangle";

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", reject);
    img.setAttribute("crossOrigin", "anonymous");
    img.src = url;
  });

async function getCroppedImg(imageSrc: string, pixelCrop: { x: number; y: number; width: number; height: number }) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext("2d")!;
  // Clear with transparent background to preserve PNG transparency
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  // Use PNG to preserve transparency
  return canvas.toDataURL("image/png");
}

const ImageUpload = ({ value, onChange, label }: ImageUploadProps) => {
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [aspectMode, setAspectMode] = useState<AspectMode>("free");
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const aspect = aspectMode === "square" ? 1 : aspectMode === "rectangle" ? 16 / 9 : undefined;

  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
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
    try {
      const croppedUrl = await getCroppedImg(cropSrc, croppedAreaPixels);
      onChange(croppedUrl);
      setCropOpen(false);
      setCropSrc("");
    } catch {
      // If cropping fails (e.g. CORS), use the original
      onChange(cropSrc);
      setCropOpen(false);
      setCropSrc("");
    }
  };

  const openCropExisting = () => {
    if (value) {
      setCropSrc(value);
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
          placeholder="Paste image URL or drag & drop below"
          className="flex-1"
        />
        {value && (
          <>
            <Button type="button" variant="outline" size="icon" onClick={openCropExisting} title="Crop">
              <Crop className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="icon" onClick={() => onChange("")} title="Remove image">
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
        className={`border-2 border-dashed rounded-none p-4 text-center cursor-pointer transition-colors ${
          isDragOver ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/50"
        }`}
      >
        <Upload className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Drag & drop an image here, or click to browse</p>
        <input ref={inputRef} type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
      </div>

      {/* Preview */}
      {value && (
        <div className="relative border border-border">
          <img src={value} alt="Preview" className="w-full max-h-40 object-contain" style={{ backgroundImage: 'repeating-conic-gradient(hsl(var(--muted)) 0% 25%, transparent 0% 50%)', backgroundSize: '16px 16px' }} />
        </div>
      )}

      {/* Crop Dialog */}
      <Dialog open={cropOpen} onOpenChange={setCropOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Crop Image</DialogTitle></DialogHeader>

          {/* Aspect ratio controls */}
          <div className="flex gap-2 mb-2">
            <Button
              type="button"
              variant={aspectMode === "free" ? "default" : "outline"}
              size="sm"
              onClick={() => setAspectMode("free")}
            >
              <Move className="h-3 w-3 mr-1" />Free
            </Button>
            <Button
              type="button"
              variant={aspectMode === "square" ? "default" : "outline"}
              size="sm"
              onClick={() => setAspectMode("square")}
            >
              <Square className="h-3 w-3 mr-1" />Square
            </Button>
            <Button
              type="button"
              variant={aspectMode === "rectangle" ? "default" : "outline"}
              size="sm"
              onClick={() => setAspectMode("rectangle")}
            >
              <RectangleHorizontal className="h-3 w-3 mr-1" />Rectangle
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
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCropOpen(false)}>Cancel</Button>
            <Button type="button" onClick={handleSaveCrop}>Apply Crop</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ImageUpload;
