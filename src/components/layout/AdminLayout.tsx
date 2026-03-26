import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard, Package, FolderOpen, Tag, ShoppingCart, Users,
  Star, BookOpen, Ticket, Layout, Navigation, PanelBottom,
  FileText, Image, Filter, MessageCircle, Mail, Settings,
  Store, LogOut,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const adminLinks = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderOpen },
  { to: "/admin/brands", label: "Brands", icon: Tag },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/blog", label: "Blog", icon: BookOpen },
  { to: "/admin/coupons", label: "Coupons", icon: Ticket },
  { to: "/admin/landing-page", label: "Landing Page", icon: Layout },
  { to: "/admin/navigation", label: "Navigation", icon: Navigation },
  { to: "/admin/footer", label: "Footer", icon: PanelBottom },
  { to: "/admin/pages", label: "Pages", icon: FileText },
  { to: "/admin/media", label: "Media", icon: Image },
  { to: "/admin/filters", label: "Filters", icon: Filter },
  { to: "/admin/chatbot", label: "Chatbot", icon: MessageCircle },
  { to: "/admin/emails", label: "Emails", icon: Mail },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 border-r border-border bg-secondary/30 hidden md:flex md:flex-col">
        <div className="p-6 pb-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Store Admin</p>
        </div>
        <ScrollArea className="flex-1 px-3">
          <nav className="space-y-0.5 pb-4">
            {adminLinks.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${active ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </ScrollArea>
        <div className="border-t border-border p-3 space-y-0.5">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 text-sm rounded-md hover:bg-accent"
          >
            <Store className="h-4 w-4 shrink-0" />
            Back to Store
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2 text-sm rounded-md hover:bg-accent w-full text-left"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>
      <div className="flex-1 p-6 md:p-8">{children}</div>
    </div>
  );
};

export default AdminLayout;
