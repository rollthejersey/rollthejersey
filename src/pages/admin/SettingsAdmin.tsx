import AdminLayout from "@/components/layout/AdminLayout";
import { Settings } from "lucide-react";

const AdminSettings = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Settings</h1>
    <p className="text-sm text-muted-foreground mb-8">Store configuration and preferences</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Settings className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Store settings coming soon. Configure payment methods, shipping zones, tax rules, and more.</p>
    </div>
  </AdminLayout>
);

export default AdminSettings;
