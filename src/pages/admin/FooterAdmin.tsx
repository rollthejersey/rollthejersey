import AdminLayout from "@/components/layout/AdminLayout";
import { PanelBottom } from "lucide-react";

const AdminFooter = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Footer</h1>
    <p className="text-sm text-muted-foreground mb-8">Customize your store footer</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <PanelBottom className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Footer editor coming soon. You'll be able to manage footer links, social media, and contact info.</p>
    </div>
  </AdminLayout>
);

export default AdminFooter;
