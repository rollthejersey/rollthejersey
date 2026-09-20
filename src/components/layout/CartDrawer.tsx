import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Minus, Plus, X } from "lucide-react";
import { useCart, lineUnitPrice } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

const CartDrawer = ({ open, onClose }: CartDrawerProps) => {
  const { cartItems, updateQuantity, removeFromCart, cartTotal } = useCart();
  const { user } = useAuth();

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="right" className="w-[300px] flex flex-col p-0">
        <SheetHeader className="p-0 border-b border-border">
          <SheetTitle className="uppercase tracking-widest text-sm bg-secondary text-secondary-foreground px-6 py-4 m-0">
            Your Bag ({cartItems.length})
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cartItems.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12 font-normal">Your bag is empty</p>
          ) : (
            cartItems.map((item) => (
              <div key={item.id} className="flex gap-4 bg-secondary text-secondary-foreground p-3 border-2 border-muted">
                <div className="w-20 h-20 bg-background flex-shrink-0">
                  {item.product?.images?.[0] && (
                    <img src={item.product.images[0] as string} alt={item.product.name} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                   <p className="text-sm font-medium truncate">{item.product?.name}</p>
                  {item.variant?.name && (
                    <p className="text-xs text-secondary-foreground/60 font-normal">{item.variant.name}</p>
                  )}
                  <p className="text-sm text-secondary-foreground/70 font-normal">৳{lineUnitPrice(item).toLocaleString()}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="text-sm w-6 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1">
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <button onClick={() => removeFromCart(item.id)} className="p-1 self-start">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t border-border p-6 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="font-normal">Subtotal</span>
              <span className="font-medium">৳{cartTotal.toLocaleString()}</span>
            </div>
            <Link to={user ? "/checkout" : "/auth"} onClick={onClose}>
              <Button className="w-full" arrow>
                {user ? "Checkout" : "Sign in to Checkout"}
              </Button>
            </Link>
            <Link to="/cart" onClick={onClose}>
              <Button variant="outline" className="w-full mt-2">View Bag</Button>
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartDrawer;
