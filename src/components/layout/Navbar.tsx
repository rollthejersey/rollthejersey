import { Link } from "react-router-dom";
import { Search, User, Heart, ShoppingBag, Menu } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { useProfile } from "@/hooks/useProfile";
import { useState } from "react";
import MobileMenu from "./MobileMenu";
import CartDrawer from "./CartDrawer";
import SearchPopup from "@/components/SearchPopup";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const fallbackLinks = [
  { label: "Home", url: "/" },
  { label: "Shop by Category", url: "/category/football" },
  { label: "Offers", url: "/category/football" },
  { label: "New Arrivals", url: "/category/football" },
  { label: "Best Seller", url: "/category/football" },
  { label: "Contact Us", url: "/pages/contact" },
];

const Navbar = () => {
  const { user } = useAuth();
  const { cartCount } = useCart();
  const { data: profile } = useProfile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: navLinks } = useSiteConfig("nav_links");
  const { data: logoConfig } = useSiteConfig("logo");
  const links = (navLinks as any[]) ?? fallbackLinks;
  const logoUrl = (logoConfig as any)?.url;

  const categories = links.map((l) => ({ name: l.label, slug: l.url }));

  const avatarUrl = profile?.avatar_url;
  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? "U";

  return (
    <>
      <nav className="sticky top-0 z-50 w-full bg-background border-b border-border transition-all duration-200">
        <div className="w-full flex items-center justify-between h-16 px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 -ml-2" onClick={() => setMobileOpen(true)} aria-label="Menu">
              <Menu className="h-4 w-4" />
            </button>

            <Link to="/" className="flex items-center gap-2 lg:gap-3">
              {logoUrl && (
                <img src={logoUrl} alt="Logo" className="h-12 lg:h-14 w-auto object-contain" />
              )}
              <span className="text-xs sm:text-sm lg:text-lg font-semibold tracking-wider uppercase leading-tight">Roll The Jersey</span>
            </Link>
          </div>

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

          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
            <button onClick={() => setSearchOpen(true)} aria-label="Search">
              <Search className="h-4 w-4 lg:h-5 lg:w-5" />
            </button>
            <Link to={user ? "/account/wishlist" : "/auth"} className="hidden sm:block" aria-label="Wishlist">
              <Heart className="h-4 w-4 lg:h-5 lg:w-5" />
            </Link>
            <button className="relative p-0" onClick={() => setCartOpen(true)} aria-label="Cart">
              <ShoppingBag className="h-4 w-4 lg:h-5 lg:w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-3.5 w-3.5 items-center justify-center bg-foreground text-background text-[9px] font-medium">
                  {cartCount}
                </span>
              )}
            </button>
            <Link to={user ? "/account/profile" : "/auth"} aria-label="Account">
              {user && avatarUrl ? (
                <Avatar className="h-5 w-5 lg:h-6 lg:w-6">
                  <AvatarImage src={avatarUrl} alt="Profile" />
                  <AvatarFallback className="text-[8px] lg:text-[10px]">{initials}</AvatarFallback>
                </Avatar>
              ) : (
                <User className="h-4 w-4 lg:h-5 lg:w-5" />
              )}
            </Link>
          </div>
        </div>
      </nav>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} categories={categories} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <SearchPopup open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
