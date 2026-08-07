import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard, Package, FolderOpen, Tag, ShoppingCart, Users,
  Star, BookOpen, Ticket, Layout, Navigation, PanelBottom,
  FileText, Image, Filter, Bot,
  Store, LogOut, PanelLeftClose, PanelLeftOpen, Megaphone, Share2, Menu, X, Trophy, Shield, Globe, Search, HelpCircle, Inbox, UserCog, Timer, CreditCard, Gauge,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const adminLinks = [
  { to: "/rtj-admin", label: "Overview", icon: LayoutDashboard },
  { to: "/rtj-admin/products", label: "Products", icon: Package },
  { to: "/rtj-admin/categories", label: "Categories", icon: FolderOpen },
  { to: "/rtj-admin/brands", label: "Brands", icon: Tag },
  { to: "/rtj-admin/leagues", label: "Leagues", icon: Trophy },
  { to: "/rtj-admin/teams", label: "Teams", icon: Shield },
  { to: "/rtj-admin/countries", label: "Countries", icon: Globe },
  { to: "/rtj-admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/rtj-admin/customers", label: "Customers", icon: Users },
  { to: "/rtj-admin/emails", label: "Inbox", icon: Inbox },
  { to: "/rtj-admin/reviews", label: "Reviews", icon: Star },
  { to: "/rtj-admin/blog", label: "Blog", icon: BookOpen },
  { to: "/rtj-admin/coupons", label: "Coupons", icon: Ticket },
  { to: "/rtj-admin/payment-methods", label: "Payment Methods", icon: CreditCard },
  { to: "/rtj-admin/notices", label: "Notices", icon: Megaphone },
  { to: "/rtj-admin/faqs", label: "FAQs", icon: HelpCircle },
  { to: "/rtj-admin/landing-page", label: "Landing Page", icon: Layout },
  { to: "/rtj-admin/navigation", label: "Navigation Bar", icon: Navigation },
  { to: "/rtj-admin/footer", label: "Footer", icon: PanelBottom },
  { to: "/rtj-admin/social-links", label: "Social Links", icon: Share2 },
  { to: "/rtj-admin/pages", label: "Pages", icon: FileText },
  { to: "/rtj-admin/media", label: "Media", icon: Image },
  { to: "/rtj-admin/image-optimization", label: "Image Optimization", icon: Gauge },
  { to: "/rtj-admin/filters", label: "Filters", icon: Filter },
  { to: "/rtj-admin/seo", label: "SEO", icon: Search },
  { to: "/rtj-admin/bot", label: "Telegram Bot", icon: Bot },
  { to: "/rtj-admin/fixtures", label: "Match Timer", icon: Timer },
  { to: "/rtj-admin/info", label: "Admin Info", icon: UserCog },
];

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/rtj-admin/login");
  };

  const NavItem = ({ to, label, icon: Icon }: { to: string; label: string; icon: React.ComponentType<any> }) => {
    const active = pathname === to;
    const linkContent = (
      <Link
        to={to}
        className={`flex items-center gap-3 px-3 py-2 text-lg font-normal rounded-md transition-all duration-300 ease-in-out ${active ? "bg-primary text-primary-foreground" : "hover:bg-accent"} ${collapsed ? "justify-center" : ""}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className={`whitespace-nowrap transition-all duration-300 ease-in-out overflow-hidden ${collapsed ? "w-0 opacity-0" : "w-auto opacity-100"}`}>{label}</span>
      </Link>
    );

    if (collapsed) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
          <TooltipContent side="right">{label}</TooltipContent>
        </Tooltip>
      );
    }
    return linkContent;
  };

  return (
    <div className="flex min-h-screen">
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 md:hidden transition-opacity duration-300 ease-in-out ${mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Mobile sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 border-r border-border bg-background flex flex-col md:hidden transition-transform duration-300 ease-in-out ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
         <div className="p-3 flex items-center justify-between px-6">
           <p className="font-medium uppercase tracking-[0.2em] text-muted-foreground text-base">Store Admin</p>
           <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="h-7 w-7">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="flex-1 px-2">
          <nav className="space-y-0.5 pb-4 text-base">
            {adminLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 text-sm font-normal rounded-md transition-colors duration-200 ${pathname === link.to ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
              >
                <link.icon className="h-4 w-4 shrink-0" />
                {link.label}
              </Link>
            ))}
          </nav>
        </ScrollArea>
        <div className="border-t border-border p-2 space-y-0.5">
          <Link to="/" className="flex items-center gap-3 px-3 py-2 text-sm rounded-md hover:bg-accent font-normal">
            <Store className="h-4 w-4 shrink-0" />Back to Store
          </Link>
          <button onClick={handleSignOut} className="flex items-center gap-3 px-3 py-2 text-sm rounded-md hover:bg-accent w-full text-left font-normal">
            <LogOut className="h-4 w-4 shrink-0" />Sign Out
          </button>
        </div>
      </aside>

      {/* Desktop sidebar — sticky so it stays visible while admin tables scroll */}
      <aside className={`${collapsed ? "w-16" : "w-60"} border-r border-border bg-secondary/30 hidden md:flex md:flex-col transition-all duration-300 ease-in-out overflow-hidden sticky top-0 self-start h-screen`}>
         <div className={`p-3 flex items-center ${collapsed ? "justify-center" : "justify-between px-6"} transition-all duration-300 ease-in-out`}>
           <p className={`font-medium uppercase tracking-[0.2em] text-muted-foreground text-base whitespace-nowrap transition-all duration-300 ease-in-out overflow-hidden ${collapsed ? "w-0 opacity-0" : "w-auto opacity-100"}`}>Store Admin</p>
           <Button variant="ghost" size="icon" onClick={() => setCollapsed(!collapsed)} className="h-7 w-7 shrink-0 transition-transform duration-200 hover:scale-105">
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>
        <ScrollArea className="flex-1 px-2">
          <nav className="space-y-0.5 pb-4 text-base">
            {adminLinks.map((link) => (
              <NavItem key={link.to} {...link} />
            ))}
          </nav>
        </ScrollArea>
        <div className="border-t border-border p-2 space-y-0.5">
          {collapsed ? (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link to="/" className="flex items-center justify-center px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors duration-200">
                    <Store className="h-4 w-4 shrink-0" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Back to Store</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={handleSignOut} className="flex items-center justify-center px-3 py-2 text-sm rounded-md hover:bg-accent w-full transition-colors duration-200">
                    <LogOut className="h-4 w-4 shrink-0" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Sign Out</TooltipContent>
              </Tooltip>
            </>
          ) : (
            <>
              <Link to="/" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent font-normal text-lg transition-colors duration-200">
                <Store className="h-4 w-4 shrink-0" /><span className="whitespace-nowrap">Back to Store</span>
              </Link>
              <button onClick={handleSignOut} className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent w-full text-left font-normal text-lg transition-colors duration-200">
                <LogOut className="h-4 w-4 shrink-0" /><span className="whitespace-nowrap">Sign Out</span>
              </button>
            </>
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        {/* Mobile header — sticky horizontal scroll nav showing ~3 items at a time */}
        <div className="md:hidden sticky top-0 z-30 bg-background border-b border-border">
          <div className="flex items-center gap-2 px-2 py-2">
            <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} className="h-8 w-8 shrink-0" aria-label="Open full admin menu">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex-1 overflow-x-auto scrollbar-hide snap-x snap-mandatory">
              <div className="flex gap-1.5 pr-2">
                {adminLinks.map((link) => {
                  const active = pathname === link.to;
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      className={`shrink-0 basis-1/3 snap-start min-w-0 flex flex-col items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[10px] uppercase tracking-wider transition-colors ${active ? "bg-primary text-primary-foreground" : "bg-secondary/40 hover:bg-secondary"}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate max-w-full">{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="p-4 sm:p-6 md:p-8">{children}</div>
      </div>
    </div>
  );
};

export default AdminLayout;
