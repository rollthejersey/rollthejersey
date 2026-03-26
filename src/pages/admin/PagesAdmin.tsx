import AdminLayout from "@/components/layout/AdminLayout";
import { FileText } from "lucide-react";

const AdminPages = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Pages</h1>
    <p className="text-sm text-muted-foreground mb-8">Manage static pages like About, Contact, and FAQ</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <FileText className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Page management coming soon. You'll be able to create and edit static pages for your store.</p>
    </div>
  </AdminLayout>
);

export default AdminPages;
