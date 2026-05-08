import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  categories: { name: string; slug: string }[];
  onOpenSearch?: () => void;
  onOpenCart?: () => void;
  customButtons?: { icon: string; label: string; url: string }[];
  builtinEnabled?: Record<string, boolean>;
  builtinUrls?: Record<string, string>;
  cartCount?: number;
}

const menuItemBase =
  "block w-full text-left uppercase tracking-widest text-xs font-normal px-4 py-3 text-foreground hover:bg-secondary hover:text-secondary-foreground transition-colors";

const iconRowBase =
  "block w-full text-left uppercase tracking-widest text-xs font-normal px-4 py-3 text-foreground hover:bg-secondary hover:text-secondary-foreground transition-colors";

const MobileMenu = ({
  open,
  onClose,
  categories,
  onOpenSearch,
  onOpenCart,
  customButtons = [],
  builtinEnabled = {},
  builtinUrls = {},
  cartCount = 0,
}: MobileMenuProps) => {
  const { user, signOut } = useAuth();
  const showBuiltin = (key: string) => builtinEnabled[key] !== false;
  const supportUrl = builtinUrls.support || "/pages/support";
  const wishlistUrl = builtinUrls.wishlist || "/account/wishlist";
  const accountUrl = builtinUrls.account || "/account/profile";

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="left" className="w-[300px] p-0 flex flex-col">
        <SheetHeader className="p-0 border-b border-border">
          <SheetTitle className="text-left uppercase tracking-widest text-sm bg-secondary text-secondary-foreground px-6 py-4 m-0">
            Menu
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col p-4 gap-1 overflow-y-auto">
          {/* Nav action buttons (mirrors desktop nav) */}
          <div className="flex flex-col gap-1 pb-2 border-b border-border">
            {showBuiltin("search") && onOpenSearch && (
              <button
                onClick={() => { onOpenSearch(); onClose(); }}
                className={iconRowBase}
              >
                <span>Search</span>
              </button>
            )}
            {showBuiltin("support") && (
              <Link to={supportUrl} onClick={onClose} className={iconRowBase}>
                <span>Support</span>
              </Link>
            )}
            {customButtons.map((b, i) => {
              return (
                <Link key={`mcb-${i}`} to={b.url || "/"} onClick={onClose} className={iconRowBase}>
                  <span>{b.label || b.icon}</span>
                </Link>
              );
            })}
            {showBuiltin("account") && (
              <Link to={user ? accountUrl : "/auth"} onClick={onClose} className={iconRowBase}>
                <span>{user ? "Account" : "Login"}</span>
              </Link>
            )}
            {showBuiltin("cart") && onOpenCart && (
              <button
                onClick={() => { onOpenCart(); onClose(); }}
                className={cn(iconRowBase, "relative")}
              >
                <span>Bag</span>
                {cartCount > 0 && (
                  <span className="absolute top-1/2 -translate-y-1/2 left-[4.5rem] flex h-4 w-4 items-center justify-center bg-foreground text-background text-[10px] font-medium rounded-full">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            {showBuiltin("wishlist") && (
              <Link to={user ? wishlistUrl : "/auth"} onClick={onClose} className={iconRowBase}>
                <span>Wishlist</span>
              </Link>
            )}
          </div>

          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              onClick={onClose}
              className={menuItemBase}
            >
              {cat.name}
            </Link>
          ))}

          <div className="mt-2 pt-2 border-t border-border flex flex-col gap-2">
            {user ? (
              <>
                <Link to="/account/profile" onClick={onClose} className={menuItemBase}>
                  My Account
                </Link>
                <Link to="/account/addresses" onClick={onClose} className={menuItemBase}>
                  Address
                </Link>
                <Link to="/account/wishlist" onClick={onClose} className={menuItemBase}>
                  Wishlist
                </Link>
                <button
                  onClick={() => {
                    signOut();
                    onClose();
                  }}
                  className={cn(menuItemBase, "text-destructive hover:bg-destructive hover:text-destructive-foreground")}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={onClose} className={menuItemBase}>
                Sign In / Register
              </Link>
            )}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
};

export default MobileMenu;
