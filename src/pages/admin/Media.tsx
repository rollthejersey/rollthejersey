import AdminLayout from "@/components/layout/AdminLayout";
import { Image } from "lucide-react";

const AdminMedia = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Media</h1>
    <p className="text-sm text-muted-foreground mb-8">Manage your media library</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Image className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Media library coming soon. Upload and manage images, videos, and other files.</p>
    </div>
  </AdminLayout>
);

export default AdminMedia;
