import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Upload, Search, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { compressImage } from "@/lib/compressImage";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface MediaFile {
  name: string;
  id: string;
  created_at: string;
  metadata: { size?: number; mimetype?: string };
}

const AdminMedia = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["media-files"],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").list("", {
        limit: 500,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error) throw error;
      return (data ?? []).filter((f) => f.name !== ".emptyFolderPlaceholder") as MediaFile[];
    },
  });

  // Also list subfolders
  const { data: subFiles = [] } = useQuery({
    queryKey: ["media-files-sub"],
    queryFn: async () => {
      const folders = ["products", "hero", "categories", "logos", "avatars"];
      const allFiles: (MediaFile & { folder: string })[] = [];
      for (const folder of folders) {
        const { data } = await supabase.storage.from("media").list(folder, {
          limit: 500,
          sortBy: { column: "created_at", order: "desc" },
        });
        if (data) {
          for (const f of data) {
            if (f.name !== ".emptyFolderPlaceholder") {
              allFiles.push({ ...f, folder } as any);
            }
          }
        }
      }
      return allFiles;
    },
  });

  const allFiles = [
    ...files.map((f) => ({ ...f, folder: "" })),
    ...subFiles,
  ];

  const getPublicUrl = (folder: string, name: string) => {
    const path = folder ? `${folder}/${name}` : name;
    return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
  };

  const filtered = allFiles.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    (f as any).folder?.toLowerCase().includes(search.toLowerCase())
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList?.length) return;
    setUploading(true);
    for (const file of Array.from(fileList)) {
      const compressed = await compressImage(file);
      const ext = compressed.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(fileName, compressed, {
        cacheControl: "31536000",
        contentType: compressed.type,
      });
      if (error) {
        toast({ title: "Upload failed", description: error.message, variant: "destructive" });
      }
    }
    setUploading(false);
    toast({ title: "Upload complete!" });
    qc.invalidateQueries({ queryKey: ["media-files"] });
    qc.invalidateQueries({ queryKey: ["media-files-sub"] });
    e.target.value = "";
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.storage.from("media").remove([deleteTarget]);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "File deleted" });
      qc.invalidateQueries({ queryKey: ["media-files"] });
      qc.invalidateQueries({ queryKey: ["media-files-sub"] });
    }
    setDeleteTarget(null);
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const isImage = (name: string) => /\.(jpg|jpeg|png|gif|webp|svg|avif)$/i.test(name);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Media</h1>
          <p className="text-sm text-muted-foreground">All uploaded images across your store</p>
        </div>
        <div>
          <input type="file" id="media-upload" className="hidden" multiple accept="image/*" onChange={handleUpload} />
          <Button onClick={() => document.getElementById("media-upload")?.click()} disabled={uploading}>
            <Upload className="h-4 w-4 mr-2" />{uploading ? "Uploading..." : "Upload Images"}
          </Button>
        </div>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search files..."
          className="pl-10"
          aria-label="Search media files"
        />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-12">Loading media...</p>
      ) : filtered.length === 0 ? (
        <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">No media files found. Upload images to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((file) => {
            const folder = (file as any).folder || "";
            const path = folder ? `${folder}/${file.name}` : file.name;
            const url = getPublicUrl(folder, file.name);
            const isCopied = copiedUrl === url;

            return (
              <div
                key={path}
                className="group border border-border overflow-hidden transition-all duration-200 hover:shadow-md"
              >
                <div className="aspect-square bg-secondary/30 relative">
                  {isImage(file.name) ? (
                    <img
                      src={url}
                      alt={file.name}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      {file.name.split(".").pop()?.toUpperCase()}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                    <button
                      onClick={() => copyUrl(url)}
                      className="p-2 bg-background/90 rounded-md hover:bg-background transition-colors"
                      aria-label="Copy URL"
                    >
                      {isCopied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => setDeleteTarget(path)}
                      className="p-2 bg-background/90 rounded-md hover:bg-background transition-colors"
                      aria-label="Delete file"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </button>
                  </div>
                </div>
                <div className="p-2">
                  <p className="text-xs truncate" title={file.name}>{file.name}</p>
                  {folder && <p className="text-xs text-muted-foreground">/{folder}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this file?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deleteTarget}</strong> from storage. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminMedia;
