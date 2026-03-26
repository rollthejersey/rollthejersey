import AdminLayout from "@/components/layout/AdminLayout";
import { Ticket } from "lucide-react";

const AdminCoupons = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Coupons</h1>
    <p className="text-sm text-muted-foreground mb-8">Create and manage discount coupons</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Ticket className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Coupon management coming soon. You'll be able to create percentage and fixed-amount discounts.</p>
    </div>
  </AdminLayout>
);

export default AdminCoupons;
