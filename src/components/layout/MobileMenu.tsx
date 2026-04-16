import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  categories: { name: string; slug: string }[];
}

const MobileMenu = ({ open, onClose, categories }: MobileMenuProps) => {
  const { user, signOut } = useAuth();

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="left" className="w-[300px] p-0">
        <SheetHeader className="p-0 border-b border-border">
          <SheetTitle className="text-left uppercase tracking-widest text-sm bg-secondary text-secondary-foreground px-6 py-4 m-0">
            Menu
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col p-6 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              onClick={onClose}
              className="relative overflow-hidden text-sm tracking-wide py-2 border-b border-border hover:text-muted-foreground transition-colors font-normal tap-slide"
            >
              {cat.name}
            </Link>
          ))}
          <div className="mt-4 pt-4 border-t border-border flex flex-col gap-3">
            {user ? (
              <>
                <Link to="/account/profile" onClick={onClose} className="text-sm font-normal tap-slide">My Account</Link>
                <Link to="/account/orders" onClick={onClose} className="text-sm font-normal tap-slide">Orders</Link>
                <Link to="/account/wishlist" onClick={onClose} className="text-sm font-normal tap-slide">Wishlist</Link>
                <button onClick={() => { signOut(); onClose(); }} className="text-sm text-left text-destructive font-normal tap-slide">
                  Sign Out
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={onClose} className="text-sm font-light tap-slide">Sign In / Register</Link>
            )}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
};

export default MobileMenu;
