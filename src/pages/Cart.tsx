import { Link } from "react-router-dom";
import { useCart, lineUnitPrice } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Minus, Plus, X } from "lucide-react";
import SEOHead from "@/components/SEOHead";

const Cart = () => {
  const { cartItems, cartTotal, updateQuantity, removeFromCart } = useCart();
  const { user } = useAuth();

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center animate-fade-in">
        <SEOHead title="Your Bag" description="Your shopping bag at Roll The Jersey." url="/cart" noindex />
        <h1 className="text-2xl mb-4">Your Bag is Empty</h1>
        <p className="text-muted-foreground font-light mb-8">Looks like you haven't added anything yet.</p>
        <Link to="/"><Button arrow>Continue Shopping</Button></Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      <SEOHead title="Your Bag" description="Review your shopping bag at Roll The Jersey." url="/cart" noindex />
      <h1 className="text-2xl mb-8">Your Bag</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {cartItems.map((item) => (
            <div key={item.id} className="flex gap-4 pb-6 border-b border-border">
              <div className="w-24 h-24 bg-secondary flex-shrink-0">
                {item.product?.images?.[0] && (
                  <img src={item.product.images[0] as string} alt={item.product.name} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                 <Link to={`/product/${item.product?.slug}`} className="text-sm font-medium hover:underline">{item.product?.name}</Link>
                {item.variant?.name && (
                  <p className="text-xs text-muted-foreground mt-1">{item.variant.name}</p>
                )}
                <p className="text-sm text-muted-foreground mt-1">৳{lineUnitPrice(item).toLocaleString()}</p>
                <div className="flex items-center gap-2 mt-3">
                  <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 border border-border">
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-sm w-8 text-center">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 border border-border">
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <div className="flex flex-col items-end justify-between">
                <button onClick={() => removeFromCart(item.id)}><X className="h-4 w-4" /></button>
                <span className="text-sm font-medium">৳{(lineUnitPrice(item) * item.quantity).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="border border-border p-6 h-fit space-y-4">
          <h3 className="uppercase tracking-widest text-sm font-medium">Order Summary</h3>
          <div className="flex justify-between text-sm">
            <span className="font-light">Subtotal</span>
            <span>৳{cartTotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-light">Delivery</span>
            <span className="text-muted-foreground">৳80 inside Dhaka · ৳150 outside</span>
          </div>
          <div className="border-t border-border pt-4 flex justify-between font-medium">
            <span>Total</span>
            <span>৳{cartTotal.toLocaleString()} + delivery</span>
          </div>
          <Link to={user ? "/checkout" : "/auth"}>
            <Button className="w-full mt-4" arrow>
              {user ? "Proceed to Checkout" : "Sign in to Checkout"}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;
