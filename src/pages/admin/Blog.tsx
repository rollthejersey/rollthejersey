import AdminLayout from "@/components/layout/AdminLayout";
import { BookOpen } from "lucide-react";

const AdminBlog = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Blog</h1>
    <p className="text-sm text-muted-foreground mb-8">Create and manage blog posts</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <BookOpen className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Blog management coming soon. You'll be able to create posts, manage drafts, and publish content.</p>
    </div>
  </AdminLayout>
);

export default AdminBlog;
