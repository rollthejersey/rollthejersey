import { Link } from "react-router-dom";
import { Search, User, Heart, ShoppingBag, Headphones } from "lucide-react";
import { useCategories } from "@/hooks/useProducts";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { useProfile } from "@/hooks/useProfile";
import { useState } from "react";
import MobileMenu from "./MobileMenu";
import MenuButton from "./MenuButton";
import CartDrawer from "./CartDrawer";
import SearchPopup from "@/components/SearchPopup";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { navIconMap } from "@/lib/navIcons";

const fallbackLinks: { label: string; url: string }[] = [];

const Navbar = () => {
  const { user } = useAuth();
  const { cartCount } = useCart();
  const { data: profile } = useProfile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: navLinks } = useSiteConfig("nav_links");
  const { data: logoConfig } = useSiteConfig("logo");
  const { data: navHeader } = useSiteConfig("nav_header");
  const { data: navButtons } = useSiteConfig("nav_buttons");
  const { data: navBuiltin } = useSiteConfig("nav_builtin");
  const { data: dbCategories = [] } = useCategories();
  const links = (navLinks as any[]) ?? fallbackLinks;
  const customButtons = (navButtons as { id?: string; icon: string; label: string; url: string }[]) ?? [];
  const builtinUrls = ((navBuiltin as any)?.urls ?? {}) as Record<string, string>;
  const builtinEnabled = ((navBuiltin as any)?.enabled ?? {}) as Record<string, boolean>;
  const builtinKeys = ["search", "support", "account", "cart", "wishlist"];
  const savedOrderRaw = ((navBuiltin as any)?.order as string[] | undefined) ?? [];
  // Migrate legacy bare-key entries to "b:<key>".
  const savedOrder = savedOrderRaw.map((s) => (s.includes(":") ? s : builtinKeys.includes(s) ? `b:${s}` : s));
  const allIds = [
    ...builtinKeys.map((k) => `b:${k}`),
    ...customButtons.map((b, i) => `c:${b.id ?? i}`),
  ];
  const combinedOrder = [
    ...savedOrder.filter((id) => allIds.includes(id)),
    ...allIds.filter((id) => !savedOrder.includes(id)),
  ];
  const showBuiltin = (key: string) => builtinEnabled[key] !== false;
  const supportUrl = builtinUrls.support || "/pages/support";
  const wishlistUrl = builtinUrls.wishlist || "/account/wishlist";
  const accountUrl = builtinUrls.account || "/account/profile";
  const cartUrl = builtinUrls.cart || "/cart";
  // Prefer the inlined base64 data URI for instant paint (no network round-trip),
  // and fall back to the storage URL for older configs that haven't been re-saved yet.
  const logoUrl = (logoConfig as any)?.base64 || (logoConfig as any)?.url;

  const headerTitle = (navHeader as any)?.title || "";
  const headerSubtitle = (navHeader as any)?.subtitle || "";

  const categories = links.map((l) => ({ name: l.label, slug: l.url }));

  const avatarUrl = profile?.avatar_url;
  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? "U";

  return (
    <>
      <nav className="lg:hidden sticky top-0 z-50 w-full bg-background border-b border-border transition-all duration-200">
        <div className="w-full flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-3">
            <MenuButton onClick={() => setMobileOpen(true)} />
            <Link to="/" className="flex items-center gap-2">
              {logoUrl && (
                <img src={logoUrl} alt="Logo" className="h-12 w-auto object-contain" />
              )}
               <span className="text-xs sm:text-sm font-medium tracking-wider uppercase leading-tight">Roll The Jersey</span>
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={() => setSearchOpen(true)} aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <Link to={user ? "/account/wishlist" : "/auth"} className="hidden sm:block" aria-label="Wishlist">
              <Heart className="h-4 w-4" />
            </Link>
            <button className="relative p-0" onClick={() => setCartOpen(true)} aria-label="Cart">
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-3.5 w-3.5 items-center justify-center bg-foreground text-background text-[9px] font-medium">
                  {cartCount}
                </span>
              )}
            </button>
            <Link to={user ? "/account/profile" : "/auth"} aria-label="Account">
              {user && avatarUrl ? (
                <Avatar className="h-5 w-5">
                  <AvatarImage src={avatarUrl} alt="Profile" />
                  <AvatarFallback className="text-[8px]">{initials}</AvatarFallback>
                </Avatar>
              ) : (
                <User className="h-4 w-4" />
              )}
            </Link>
          </div>
        </div>
      </nav>

      <nav className="hidden lg:block sticky top-0 z-50 w-full bg-background border-b border-border transition-all duration-200">
        <div className="w-full flex items-center justify-between h-24 px-14 border-b border-border/50">
          <div className="flex items-center gap-4">
            <MenuButton onClick={() => setMobileOpen(true)} className="!p-0" />
            <Link to="/" className="flex items-center gap-3 shrink-0">
              {logoUrl && (
                <img src={logoUrl} alt="Logo" className="h-28 w-auto object-contain pb-0 mt-0 mb-[5px]" />
              )}
            </Link>
          </div>

          <div className="flex flex-col items-center text-center absolute left-1/2 -translate-x-1/2 max-w-[32%] pointer-events-none">
            <span className="font-bold tracking-[0.2em] uppercase text-base xl:text-xl whitespace-nowrap">{headerTitle}</span>
            <span className="text-muted-foreground tracking-wide uppercase text-xs xl:text-sm whitespace-nowrap truncate max-w-full">{headerSubtitle}</span>
          </div>

          <div className="flex items-center gap-2 xl:gap-4 shrink-0">
            {combinedOrder.map((entryId) => {
              if (entryId.startsWith("c:")) {
                const cid = entryId.slice(2);
                const b = customButtons.find((cb, i) => (cb.id ?? String(i)) === cid);
                if (!b) return null;
                const Icon = navIconMap[b.icon] ?? navIconMap.Star;
                return (
                  <Link key={entryId} to={b.url || "/"} className="nav-circle-reveal flex flex-col items-center gap-1 px-2 xl:px-3 py-2" aria-label={b.label || b.icon}>
                    <Icon className="h-5 w-5 xl:h-6 xl:w-6 relative z-10" />
                    {b.label && <span className="tracking-wide text-xs xl:text-sm relative z-10">{b.label}</span>}
                  </Link>
                );
              }
              const key = entryId.slice(2);
              if (!showBuiltin(key)) return null;
              if (key === "search") {
                return (
                  <button key="search" onClick={() => setSearchOpen(true)} className="nav-circle-reveal flex flex-col items-center gap-1 px-2 xl:px-3 py-2" aria-label="Search">
                    <Search className="h-5 w-5 xl:h-6 xl:w-6 relative z-10" />
                    <span className="tracking-wide text-xs xl:text-sm relative z-10">Search</span>
                  </button>
                );
              }
              if (key === "support") {
                return (
                  <Link key="support" to={supportUrl} className="nav-circle-reveal flex flex-col items-center gap-1 px-2 xl:px-3 py-2">
                    <Headphones className="h-5 w-5 xl:h-6 xl:w-6 relative z-10" />
                    <span className="tracking-wide text-xs xl:text-sm relative z-10">Support</span>
                  </Link>
                );
              }
              if (key === "account") {
                return (
                  <Link key="account" to={user ? accountUrl : "/auth"} className="nav-circle-reveal flex flex-col items-center gap-1 px-2 xl:px-3 py-2" aria-label="Account">
                    {user && avatarUrl ? (
                      <>
                        <Avatar className="h-5 w-5 xl:h-6 xl:w-6 relative z-10">
                          <AvatarImage src={avatarUrl} alt="Profile" />
                          <AvatarFallback className="text-[9px]">{initials}</AvatarFallback>
                        </Avatar>
                        <span className="tracking-wide text-xs xl:text-sm relative z-10">Account</span>
                      </>
                    ) : (
                      <>
                        <User className="h-5 w-5 xl:h-6 xl:w-6 relative z-10" />
                        <span className="tracking-wide text-xs xl:text-sm relative z-10">Login</span>
                      </>
                    )}
                  </Link>
                );
              }
              if (key === "cart") {
                return (
                  <button key="cart" className="nav-circle-reveal relative flex flex-col items-center gap-1 px-2 xl:px-3 py-2" onClick={() => setCartOpen(true)} aria-label="Cart">
                    <ShoppingBag className="h-5 w-5 xl:h-6 xl:w-6 relative z-10" />
                    {cartCount > 0 && (
                      <span className="absolute -top-1.5 right-0 flex h-4 w-4 items-center justify-center bg-foreground text-background text-[10px] font-medium rounded-full z-20">
                        {cartCount}
                      </span>
                    )}
                    <span className="tracking-wide text-xs xl:text-sm relative z-10">Bag</span>
                  </button>
                );
              }
              if (key === "wishlist") {
                return (
                  <Link key="wishlist" to={user ? wishlistUrl : "/auth"} className="nav-circle-reveal flex flex-col items-center gap-1 px-2 xl:px-3 py-2" aria-label="Wishlist">
                    <Heart className="h-5 w-5 xl:h-6 xl:w-6 relative z-10" />
                    <span className="tracking-wide text-xs xl:text-sm relative z-10">Wishlist</span>
                  </Link>
                );
              }
              return null;
            })}
          </div>
        </div>

        <div className="w-full flex items-center justify-center gap-8 h-12 px-10 overflow-x-auto scrollbar-hide bg-secondary">
          {dbCategories.map((cat: any) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="tracking-[0.15em] uppercase whitespace-nowrap font-normal text-secondary-foreground text-base relative after:content-[''] after:absolute after:w-full after:scale-x-0 after:h-[2px] after:bottom-0 after:left-0 after:bg-secondary-foreground after:origin-center after:transition-transform after:duration-300 hover:after:scale-x-100 active:after:scale-x-100 transition-opacity duration-200 hover:opacity-80"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </nav>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        categories={categories}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        customButtons={customButtons}
        builtinEnabled={builtinEnabled}
        builtinUrls={builtinUrls}
        cartCount={cartCount}
      />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <SearchPopup open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
