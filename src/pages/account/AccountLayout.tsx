import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const links = [
  { to: "/account/orders", label: "ORDERS" },
  { to: "/account/wishlist", label: "WISHLIST" },
  { to: "/account/addresses", label: "ADRESSES" },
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
        <div className="container mx-auto px-2 md:px-4 flex md:justify-center items-stretch overflow-x-auto snap-x snap-mandatory scrollbar-hide md:gap-6 md:overflow-x-visible">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`shrink-0 basis-1/4 snap-start md:basis-auto whitespace-nowrap text-sm py-3 border-b-2 transition-colors text-center ${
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
              className="shrink-0 basis-1/4 md:basis-auto snap-start whitespace-nowrap text-sm py-3 border-b-2 border-transparent font-medium text-primary hover:text-primary/80 text-center"
            >
              Admin Dashboard
            </Link>
          )}
          <button
            onClick={signOut}
            className="shrink-0 basis-1/4 md:basis-auto snap-start whitespace-nowrap text-sm py-3 border-b-2 border-transparent text-destructive hover:text-destructive/80 font-normal text-center"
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
