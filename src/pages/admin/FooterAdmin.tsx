import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Save, Upload, Loader2, X } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Cropper from "react-easy-crop";

const SUPABASE_URL = "https://efubffrsnjeiqttqxlfd.supabase.co";

async function getCroppedPng(imageSrc: string, pixelCrop: { x: number; y: number; width: number; height: number }): Promise<Blob> {
  const image = new window.Image();
  image.crossOrigin = "anonymous";
  await new Promise<void>((res, rej) => { image.onload = () => res(); image.onerror = rej; image.src = imageSrc; });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(pixelCrop.width));
  canvas.height = Math.max(1, Math.round(pixelCrop.height));
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, canvas.width, canvas.height);
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas.toBlob failed"))), "image/png")
  );
}

const ASPECT_PRESETS: { label: string; value: number }[] = [
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:4", value: 3 / 4 },
  { label: "16:9", value: 16 / 9 },
  { label: "9:16", value: 9 / 16 },
  { label: "3:2", value: 3 / 2 },
  { label: "2:3", value: 2 / 3 },
];

interface FooterLink { label: string; url: string; }
interface FooterSection { title: string; links: FooterLink[]; }
interface DeveloperCredit { label: string; name: string; url: string; image?: string; imageSize?: number; }

const AdminFooter = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [sections, setSections] = useState<FooterSection[]>([]);
  const [paymentImages, setPaymentImages] = useState<string[]>([]);
  const [credit, setCredit] = useState<DeveloperCredit>({ label: "Developed by", name: "", url: "", image: "", imageSize: 32 });
  const [uploading, setUploading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  // Cropper state for developer avatar
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState<number>(1);
  const [customW, setCustomW] = useState<number>(1);
  const [customH, setCustomH] = useState<number>(1);
  const [croppedPixels, setCroppedPixels] = useState<any>(null);
  const onCropComplete = useCallback((_: any, p: any) => setCroppedPixels(p), []);

  const { data: config } = useQuery({
    queryKey: ["site-config", "footer_sections"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "footer_sections").single();
      return data?.value ?? [];
    },
  });

  const { data: paymentConfig } = useQuery({
    queryKey: ["site-config", "footer_payments"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "footer_payments").single();
      return data?.value ?? [];
    },
  });

  const { data: creditConfig } = useQuery({
    queryKey: ["site-config", "footer_developer_credit"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "footer_developer_credit").single();
      return data?.value ?? null;
    },
  });

  useEffect(() => { if (config) setSections(config); }, [config]);
  useEffect(() => { if (paymentConfig) setPaymentImages(paymentConfig); }, [paymentConfig]);
  useEffect(() => { if (creditConfig) setCredit({ label: creditConfig.label ?? "Developed by", name: creditConfig.name ?? "", url: creditConfig.url ?? "", image: creditConfig.image ?? "", imageSize: creditConfig.imageSize ?? 32 }); }, [creditConfig]);

  const addSection = () => setSections([...sections, { title: "", links: [] }]);
  const removeSection = (i: number) => setSections(sections.filter((_, idx) => idx !== i));
  const updateSectionTitle = (i: number, title: string) => {
    const u = [...sections]; u[i] = { ...u[i], title }; setSections(u);
  };
  const addLink = (si: number) => {
    const u = [...sections]; u[si] = { ...u[si], links: [...u[si].links, { label: "", url: "" }] }; setSections(u);
  };
  const removeLink = (si: number, li: number) => {
    const u = [...sections]; u[si] = { ...u[si], links: u[si].links.filter((_, idx) => idx !== li) }; setSections(u);
  };
  const updateLink = (si: number, li: number, field: string, val: string) => {
    const u = [...sections]; const links = [...u[si].links]; (links[li] as any)[field] = val; u[si] = { ...u[si], links }; setSections(u);
  };

  const handleUploadPayment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop() ?? "webp";
        const fileName = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from("media").upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });
        if (error) throw error;
        newUrls.push(`${SUPABASE_URL}/storage/v1/object/public/media/${fileName}`);
      }
      setPaymentImages((prev) => [...prev, ...newUrls]);
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removePaymentImage = (i: number) => {
    setPaymentImages((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setAspect(1);
      setCroppedPixels(null);
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveCrop = async () => {
    if (!cropSrc || !croppedPixels) return;
    setUploadingAvatar(true);
    try {
      const blob = await getCroppedPng(cropSrc, croppedPixels);
      const fileName = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;
      const { error } = await supabase.storage.from("media").upload(fileName, blob, {
        cacheControl: "3600",
        upsert: false,
        contentType: "image/png",
      });
      if (error) throw error;
      setCredit((c) => ({ ...c, image: `${SUPABASE_URL}/storage/v1/object/public/media/${fileName}` }));
      setCropOpen(false);
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const { error: e1 } = await (supabase as any).from("site_config").upsert({ key: "footer_sections", value: sections, updated_at: now }, { onConflict: "key" });
    const { error: e2 } = await (supabase as any).from("site_config").upsert({ key: "footer_payments", value: paymentImages, updated_at: now }, { onConflict: "key" });
    const { error: e3 } = await (supabase as any).from("site_config").upsert({ key: "footer_developer_credit", value: credit, updated_at: now }, { onConflict: "key" });
    const error = e1 || e2 || e3;
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Footer saved!" });
    qc.invalidateQueries({ queryKey: ["site-config"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Footer</h1>
          <p className="text-sm text-muted-foreground">Customize your store footer sections and links</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addSection}><Plus className="h-4 w-4 mr-2" />Add Section</Button>
          <Button onClick={handleSave}><Save className="h-4 w-4 mr-2" />Save</Button>
        </div>
      </div>

      {/* We Accept - Payment Logos */}
      <div className="border border-border p-6 space-y-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-xs uppercase tracking-wider">We Accept — Payment Logos</Label>
            <p className="text-xs text-muted-foreground mt-1">Upload payment method logos (bKash, Nagad, Visa, etc.)</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
            Upload
          </Button>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleUploadPayment} className="hidden" />
        </div>

        {paymentImages.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {paymentImages.map((url, i) => (
              <div key={i} className="relative group border border-border p-2 bg-muted/30">
                <img src={url} alt={`Payment ${i + 1}`} className="h-10 w-auto object-contain" />
                <button
                  onClick={() => removePaymentImage(i)}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-2">No payment logos added yet.</p>
        )}
      </div>

      {/* Developer Credit */}
      <div className="border border-border p-6 space-y-4 mb-6">
        <div>
          <Label className="text-xs uppercase tracking-wider">Developer Credit</Label>
          <p className="text-xs text-muted-foreground mt-1">Shown centered at the bottom of the storefront footer. Clicking the name opens the link in a new tab.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label className="text-xs">Prefix</Label>
            <Input value={credit.label} onChange={(e) => setCredit({ ...credit, label: e.target.value })} placeholder="Developed by" />
          </div>
          <div>
            <Label className="text-xs">Name</Label>
            <Input value={credit.name} onChange={(e) => setCredit({ ...credit, name: e.target.value })} placeholder="Your name" />
          </div>
          <div>
            <Label className="text-xs">Link URL</Label>
            <Input value={credit.url} onChange={(e) => setCredit({ ...credit, url: e.target.value })} placeholder="https://facebook.com/yourprofile" />
          </div>
        </div>
        <div>
          <Label className="text-xs">Developer Image</Label>
          <p className="text-xs text-muted-foreground mt-1 mb-2">Shown as a small round avatar beside the name. Clicking it uses the same Link URL above.</p>
          <div className="flex items-center gap-3">
            {credit.image ? (
              <div className="relative group">
                <img src={credit.image} alt="Developer avatar" className="h-12 w-12 rounded-full object-cover border border-border" />
                <button
                  onClick={() => setCredit({ ...credit, image: "" })}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="h-12 w-12 rounded-full border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground">None</div>
            )}
            <Button variant="outline" size="sm" onClick={() => avatarRef.current?.click()} disabled={uploadingAvatar}>
              {uploadingAvatar ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
              {credit.image ? "Replace" : "Upload"}
            </Button>
            <Input value={credit.image ?? ""} onChange={(e) => setCredit({ ...credit, image: e.target.value })} placeholder="Or paste image URL" className="flex-1" />
            <input ref={avatarRef} type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
          </div>
          <div className="mt-3 flex items-center gap-3 max-w-sm">
            <Label className="text-xs whitespace-nowrap">Image size (px)</Label>
            <Input
              type="number"
              min={16}
              max={96}
              value={credit.imageSize ?? 32}
              onChange={(e) => setCredit({ ...credit, imageSize: Number(e.target.value) || 32 })}
            />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {sections.map((section, si) => (
          <div key={si} className="border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <Label className="text-xs">Section Title</Label>
                <Input value={section.title} onChange={(e) => updateSectionTitle(si, e.target.value)} placeholder="e.g. Shop" />
              </div>
              <Button variant="ghost" size="icon" onClick={() => removeSection(si)}><Trash2 className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2">
              {section.links.map((link, li) => (
                <div key={li} className="flex items-center gap-3">
                  <Input value={link.label} onChange={(e) => updateLink(si, li, "label", e.target.value)} placeholder="Label" className="flex-1" />
                  <Input value={link.url} onChange={(e) => updateLink(si, li, "url", e.target.value)} placeholder="URL" className="flex-1" />
                  <Button variant="ghost" size="icon" onClick={() => removeLink(si, li)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => addLink(si)}><Plus className="h-3 w-3 mr-1" />Add Link</Button>
            </div>
          </div>
        ))}
        {sections.length === 0 && (
          <div className="border border-border p-6 text-center text-muted-foreground text-sm">No footer sections. Add one above.</div>
        )}
      </div>

      {/* Free-aspect image cropper for developer avatar */}
      <Dialog open={cropOpen} onOpenChange={setCropOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Crop Developer Image</DialogTitle></DialogHeader>
          <div className="relative w-full h-[320px] bg-[repeating-conic-gradient(#e5e7eb_0deg_90deg,#f8fafc_90deg_180deg)] bg-[length:16px_16px]">
            {cropSrc && (
              <Cropper
                image={cropSrc}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                restrictPosition={false}
                objectFit="contain"
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {ASPECT_PRESETS.map((p) => (
              <Button
                key={p.label}
                type="button"
                size="sm"
                variant={aspect === p.value ? "default" : "outline"}
                onClick={() => setAspect(p.value)}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs whitespace-nowrap">Custom ratio</Label>
            <Input
              type="number"
              min={1}
              value={customW}
              onChange={(e) => { const v = Math.max(1, Number(e.target.value) || 1); setCustomW(v); setAspect(v / customH); }}
              className="w-20"
            />
            <span className="text-muted-foreground">:</span>
            <Input
              type="number"
              min={1}
              value={customH}
              onChange={(e) => { const v = Math.max(1, Number(e.target.value) || 1); setCustomH(v); setAspect(customW / v); }}
              className="w-20"
            />
          </div>
          <div className="flex items-center gap-3">
            <Label className="text-xs whitespace-nowrap">Zoom</Label>
            <input type="range" min={0.5} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1" />
          </div>
          <p className="text-xs text-muted-foreground">Transparent PNGs are preserved. Choose an aspect preset or "Free" for any ratio, drag to pan and pinch/scroll to zoom.</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCropOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCrop} disabled={uploadingAvatar}>
              {uploadingAvatar ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminFooter;
