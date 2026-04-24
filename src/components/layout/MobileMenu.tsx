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
  "block w-full text-left uppercase tracking-widest text-xs font-normal px-4 py-3 text-foreground hover:bg-secondary hover:text-secondary-foreground transition-colors";

const MobileMenu = ({ open, onClose, categories }: MobileMenuProps) => {
  const { user, signOut } = useAuth();

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="left" className="w-[300px] p-0 flex flex-col">
        <SheetHeader className="p-0 border-b border-border">
          <SheetTitle className="text-left uppercase tracking-widest text-sm bg-secondary text-secondary-foreground px-6 py-4 m-0">
            Menu
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col p-4 gap-2 overflow-y-auto">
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
                <Link to="/account/orders" onClick={onClose} className={menuItemBase}>
                  Orders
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
