import AdminLayout from "@/components/layout/AdminLayout";
import { Mail } from "lucide-react";

const AdminEmails = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Emails</h1>
    <p className="text-sm text-muted-foreground mb-8">Manage email templates and campaigns</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Mail className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Email management coming soon. Customize order confirmations, shipping updates, and marketing emails.</p>
    </div>
  </AdminLayout>
);

export default AdminEmails;
