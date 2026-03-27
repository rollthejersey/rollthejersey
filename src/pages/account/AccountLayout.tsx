import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Menu, X } from "lucide-react";

const links = [
  { to: "/account/orders", label: "Orders" },
  { to: "/account/wishlist", label: "Wishlist" },
  { to: "/account/addresses", label: "Addresses" },
  { to: "/account/profile", label: "Profile" },
];

const AccountLayout = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const { signOut, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" });
      return !!data;
    },
  });

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      {/* Toggle button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="flex items-center gap-2 mb-4 text-sm font-medium uppercase tracking-widest hover:text-muted-foreground transition-colors"
      >
        {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        My Account
      </button>

      <div className="flex gap-8">
        {/* Animated sidebar */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out ${sidebarOpen ? "w-48 opacity-100" : "w-0 opacity-0"}`}
        >
          <aside className="space-y-1 min-w-[12rem]">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setSidebarOpen(false)}
                className={`block text-sm py-2 transition-colors ${pathname === link.to ? "font-medium" : "font-normal text-muted-foreground hover:text-foreground"}`}
              >
                {link.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center gap-2 text-sm py-2 font-medium text-primary hover:text-primary/80 mt-4"
              >
                Admin Dashboard
              </Link>
            )}
            <button onClick={signOut} className="block text-sm py-2 text-destructive hover:text-destructive/80 mt-2 font-normal">
              Sign Out
            </button>
          </aside>
        </div>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
};

export default AccountLayout;
