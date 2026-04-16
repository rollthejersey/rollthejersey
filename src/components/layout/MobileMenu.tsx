import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  categories: { name: string; slug: string }[];
}

const menuItemBase =
  "group relative overflow-hidden block w-full text-left uppercase tracking-widest text-sm font-normal px-5 py-4 border-2 border-muted bg-secondary text-secondary-foreground active:scale-[0.97] transition-transform";

const menuItemOverlay =
  "absolute inset-0 bg-background origin-left scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]";

const MobileMenu = ({ open, onClose, categories }: MobileMenuProps) => {
  const { user, signOut } = useAuth();

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="left" className="w-[320px] p-0 flex flex-col">
        <SheetHeader className="p-0 border-b border-border">
          <SheetTitle className="text-left uppercase tracking-widest text-sm bg-secondary text-secondary-foreground px-6 py-4 m-0">
            Menu
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col p-5 gap-3 overflow-y-auto">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              onClick={onClose}
              className={menuItemBase}
            >
              <span className={menuItemOverlay} />
              <span className="relative z-10">{cat.name}</span>
            </Link>
          ))}

          <div className="mt-2 pt-3 border-t border-border flex flex-col gap-3">
            {user ? (
              <>
                <Link to="/account/profile" onClick={onClose} className={menuItemBase}>
                  <span className={menuItemOverlay} />
                  <span className="relative z-10">My Account</span>
                </Link>
                <Link to="/account/orders" onClick={onClose} className={menuItemBase}>
                  <span className={menuItemOverlay} />
                  <span className="relative z-10">Orders</span>
                </Link>
                <Link to="/account/wishlist" onClick={onClose} className={menuItemBase}>
                  <span className={menuItemOverlay} />
                  <span className="relative z-10">Wishlist</span>
                </Link>
                <button
                  onClick={() => {
                    signOut();
                    onClose();
                  }}
                  className={cn(menuItemBase, "text-destructive")}
                >
                  <span className={menuItemOverlay} />
                  <span className="relative z-10">Sign Out</span>
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={onClose} className={menuItemBase}>
                <span className={menuItemOverlay} />
                <span className="relative z-10">Sign In / Register</span>
              </Link>
            )}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
};

export default MobileMenu;
