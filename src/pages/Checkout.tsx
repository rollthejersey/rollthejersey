import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import { supabase } from "@/integrations/supabase/client";
import { useOrders } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const Checkout = () => {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { createOrder } = useOrders();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({ line1: "", line2: "", city: "", postal_code: "" });

  const shipping = cartTotal >= 5000 ? 0 : 150;
  const total = cartTotal + shipping;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const order = await createOrder.mutateAsync({
        total,
        shippingAddress: { ...address, country: "Bangladesh" },
        items: cartItems.map((i) => ({
          product_id: i.product_id,
          variant_id: i.variant_id ?? undefined,
          quantity: i.quantity,
          unit_price: i.product?.price ?? 0,
        })),
      });
      // Send Telegram notification (fire-and-forget)
      supabase.functions.invoke("notify-order", { body: { order_id: order.id } }).catch(console.error);
      await clearCart();
      toast({ title: "Order placed!", description: "Your order has been placed. We will contact you within 24 hours." });
      navigate("/account/orders");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Your bag is empty. Add some items first.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-lg animate-fade-in">
      <h1 className="text-2xl mb-8">Checkout</h1>
      <form onSubmit={handlePlaceOrder} className="space-y-6">
        <div className="space-y-4">
          <h3 className="uppercase tracking-widest text-sm font-medium">Shipping Address</h3>
          <div className="space-y-2">
            <Label>Address Line 1</Label>
            <Input value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Address Line 2</Label>
            <Input value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>City</Label>
              <Input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Postal Code</Label>
              <Input value={address.postal_code} onChange={(e) => setAddress({ ...address, postal_code: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-6 space-y-3">
          <h3 className="uppercase tracking-widest text-sm font-medium">Order Summary</h3>
          {cartItems.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="font-light">{item.product?.name} × {item.quantity}</span>
              <span>৳{((item.product?.price ?? 0) * item.quantity).toLocaleString()}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm">
            <span className="font-light">Shipping</span>
            <span>{shipping === 0 ? "Free" : `৳${shipping}`}</span>
          </div>
          <div className="flex justify-between font-medium border-t border-border pt-3">
            <span>Total</span>
            <span>৳{total.toLocaleString()}</span>
          </div>
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={loading} arrow>
          {loading ? "Placing Order..." : "Place Order"}
        </Button>
      </form>
    </div>
  );
};

export default Checkout;
