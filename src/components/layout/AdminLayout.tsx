import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingCart, FolderOpen, Users } from "lucide-react";

const adminLinks = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/categories", label: "Categories", icon: FolderOpen },
  { to: "/admin/users", label: "Users", icon: Users },
];

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 border-r border-border bg-secondary/30 p-6 hidden md:block">
        <Link to="/" className="text-sm font-semibold uppercase tracking-widest mb-8 block">RTJ Admin</Link>
        <nav className="space-y-1">
          {adminLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${active ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex-1 p-6 md:p-8">{children}</div>
    </div>
  );
};

export default AdminLayout;
