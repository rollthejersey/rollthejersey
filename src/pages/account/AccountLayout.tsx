import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
    <div className="animate-fade-in">
      {/* Centered horizontal nav bar */}
      <nav className="border-b border-border bg-background">
        <div className="container mx-auto px-4 flex items-center justify-center gap-6 overflow-x-auto">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`whitespace-nowrap text-sm py-3 border-b-2 transition-colors ${
                pathname === link.to
                  ? "border-foreground font-medium"
                  : "border-transparent font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/rtj-admin"
              className="whitespace-nowrap text-sm py-3 border-b-2 border-transparent font-medium text-primary hover:text-primary/80"
            >
              Admin Dashboard
            </Link>
          )}
          <button
            onClick={signOut}
            className="whitespace-nowrap text-sm py-3 border-b-2 border-transparent text-destructive hover:text-destructive/80 font-normal"
          >
            Sign Out
          </button>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 flex justify-center">
        <div className="w-full max-w-lg">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AccountLayout;
