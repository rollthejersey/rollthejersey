import AdminLayout from "@/components/layout/AdminLayout";
import { Star } from "lucide-react";

const AdminReviews = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Reviews</h1>
    <p className="text-sm text-muted-foreground mb-8">Manage product reviews and ratings</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <Star className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">No reviews yet. Reviews will appear here once customers start rating products.</p>
    </div>
  </AdminLayout>
);

export default AdminReviews;
