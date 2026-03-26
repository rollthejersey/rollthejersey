import AdminLayout from "@/components/layout/AdminLayout";
import { Layout } from "lucide-react";

const AdminLandingPage = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Landing Page</h1>
    <p className="text-sm text-muted-foreground mb-8">Customize your storefront landing page</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Layout className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Landing page builder coming soon. You'll be able to customize hero banners, featured sections, and more.</p>
    </div>
  </AdminLayout>
);

export default AdminLandingPage;
