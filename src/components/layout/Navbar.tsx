import { Link } from "react-router-dom";
import { Search, User, Heart, ShoppingBag, Menu } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { useState } from "react";
import MobileMenu from "./MobileMenu";
import CartDrawer from "./CartDrawer";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const fallbackLinks = [
  { label: "Football", url: "/category/football" },
  { label: "Cricket", url: "/category/cricket" },
  { label: "Basketball", url: "/category/basketball" },
  { label: "Retro", url: "/category/retro" },
];

const Navbar = () => {
  const { user } = useAuth();
  const { cartCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { data: navLinks } = useSiteConfig("nav_links");
  const links = (navLinks as any[]) ?? fallbackLinks;

  const categories = links.map((l) => ({ name: l.label, slug: l.url }));

  return (
    <>
      <nav className="sticky top-0 z-50 w-full bg-background border-b border-border transition-all duration-200">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <button className="lg:hidden p-2 -ml-2" onClick={() => setMobileOpen(true)} aria-label="Menu">
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="text-lg font-semibold tracking-wider uppercase">
            Roll The Jersey
          </Link>

          <div className="hidden lg:flex items-center gap-8">
            {links.map((link: any) => (
              <Link
                key={link.url}
                to={link.url}
                className="tracking-wide hover:text-muted-foreground transition-colors duration-200 font-normal text-base"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <Link to="/search" className="hidden sm:block" aria-label="Search">
              <Search className="h-5 w-5" />
            </Link>
            <Link to={user ? "/account/profile" : "/auth"} aria-label="Account">
              <User className="h-5 w-5" />
            </Link>
            <Link to={user ? "/account/wishlist" : "/auth"} className="hidden sm:block" aria-label="Wishlist">
              <Heart className="h-5 w-5" />
            </Link>
            <button className="relative p-0" onClick={() => setCartOpen(true)} aria-label="Cart">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-4 w-4 items-center justify-center bg-foreground text-background text-[10px] font-medium">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} categories={categories} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
};

export default Navbar;
