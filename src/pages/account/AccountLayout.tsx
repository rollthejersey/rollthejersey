import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Shield } from "lucide-react";

const links = [
  { to: "/account/orders", label: "Orders" },
  { to: "/account/wishlist", label: "Wishlist" },
  { to: "/account/addresses", label: "Addresses" },
  { to: "/account/profile", label: "Profile" },
];

const AccountLayout = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const { signOut, user } = useAuth();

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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <aside className="space-y-1">
          <h3 className="uppercase tracking-widest text-sm font-medium mb-4">My Account</h3>
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`block text-sm py-2 transition-colors ${pathname === link.to ? "font-medium" : "font-light text-muted-foreground hover:text-foreground"}`}
            >
              {link.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-2 text-sm py-2 font-medium text-primary hover:text-primary/80 mt-4"
            >
              <Shield className="h-4 w-4" />
              Admin Dashboard
            </Link>
          )}
          <button onClick={signOut} className="block text-sm py-2 font-light text-destructive hover:text-destructive/80 mt-2">
            Sign Out
          </button>
        </aside>
        <div className="md:col-span-3">{children}</div>
      </div>
    </div>
  );
};

export default AccountLayout;
