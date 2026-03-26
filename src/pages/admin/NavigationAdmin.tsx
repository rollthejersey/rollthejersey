import AdminLayout from "@/components/layout/AdminLayout";
import { Navigation } from "lucide-react";

const AdminNavigation = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Navigation</h1>
    <p className="text-sm text-muted-foreground mb-8">Manage your store navigation menus</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Navigation className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Navigation editor coming soon. You'll be able to customize menu items and their order.</p>
    </div>
  </AdminLayout>
);

export default AdminNavigation;
