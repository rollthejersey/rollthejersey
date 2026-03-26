import AdminLayout from "@/components/layout/AdminLayout";
import { Filter } from "lucide-react";

const AdminFilters = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Filters</h1>
    <p className="text-sm text-muted-foreground mb-8">Manage product filters and attributes</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Filter className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Filter management coming soon. You'll be able to create size, color, and custom attribute filters.</p>
    </div>
  </AdminLayout>
);

export default AdminFilters;
