import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useCart, lineUnitPrice } from "@/hooks/useCart";
import { supabase } from "@/integrations/supabase/client";
import { useOrders } from "@/hooks/useOrders";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Minus, Plus, Trash2, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";

const BD_DIVISIONS = [
  "Barishal", "Chattogram", "Dhaka", "Khulna", "Mymensingh", "Rajshahi", "Rangpur", "Sylhet"
];

const BD_DISTRICTS = [
  "Barguna","Barishal","Bhola","Jhalokati","Patuakhali","Pirojpur",
  "Bandarban","Brahmanbaria","Chandpur","Chattogram","Comilla","Cox's Bazar","Feni","Khagrachhari","Lakshmipur","Noakhali","Rangamati",
  "Dhaka","Faridpur","Gazipur","Gopalganj","Kishoreganj","Madaripur","Manikganj","Munshiganj","Narayanganj","Narsingdi","Rajbari","Shariatpur","Tangail",
  "Bagerhat","Chuadanga","Jessore","Jhenaidah","Khulna","Kushtia","Magura","Meherpur","Narail","Satkhira",
  "Jamalpur","Mymensingh","Netrokona","Sherpur",
  "Bogra","Chapainawabganj","Joypurhat","Naogaon","Natore","Nawabganj","Pabna","Rajshahi","Sirajganj",
  "Dinajpur","Gaibandha","Kurigram","Lalmonirhat","Nilphamari","Panchagarh","Rangpur","Thakurgaon",
  "Habiganj","Moulvibazar","Sunamganj","Sylhet"
];

const Checkout = () => {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { cartItems, cartTotal, clearCart, updateQuantity, removeFromCart } = useCart();
  const { createOrder } = useOrders();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("cod");

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ["payment-methods"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("payment_methods")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as { id: string; key: string; label: string; description: string | null; is_enabled: boolean }[];
    },
  });

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    division: "",
    postal_code: "",
    country: "Bangladesh",
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      fullName: profile?.full_name || prev.fullName,
      phone: profile?.phone || prev.phone,
      email: user?.email || prev.email,
    }));
  }, [profile, user]);

  const isDhaka =
    form.city.trim().toLowerCase() === "dhaka" ||
    form.division.trim().toLowerCase() === "dhaka";
  const shipping = cartItems.length === 0 ? 0 : isDhaka ? 80 : 150;
  const total = cartTotal + shipping;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.city) {
      toast({ title: "City required", description: "Please select your city.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const result = await createOrder.mutateAsync({
        shippingAddress: {
          line1: form.line1,
          line2: form.line2,
          city: form.city,
          division: form.division,
          postal_code: form.postal_code,
          country: form.country,
          full_name: form.fullName,
          email: form.email,
          phone: form.phone,
        },
        items: cartItems.map((i) => ({
          product_id: i.product_id,
          variant_id: i.variant_id ?? null,
          quantity: i.quantity,
        })),
        paymentMethod,
      });
      supabase.functions.invoke("notify-order", { body: { order_id: result.order_id } }).catch(console.error);
      // Resolve variant info (size + options) so the receipt email can show full detail
      const variantIds = cartItems.map((i: any) => i.variant_id).filter(Boolean) as string[];
      let variantMap: Record<string, { name: string; options: any }> = {};
      if (variantIds.length) {
        const { data: vRows } = await supabase
          .from("product_variants")
          .select("id, name, options")
          .in("id", variantIds);
        (vRows ?? []).forEach((v: any) => {
          variantMap[v.id] = { name: v.name, options: v.options };
        });
      }
      // Send branded purchase-receipt email to customer
      supabase.functions.invoke("send-email", {
        body: {
          template: "order-confirmation",
          to: form.email,
          data: {
            customerName: form.fullName,
            orderId: result.order_id,
            items: cartItems.map((i: any) => {
              const v = i.variant_id ? variantMap[i.variant_id] : null;
              return {
                name: i.product?.name ?? "Item",
                size: v?.name ?? i.variant?.name ?? null,
                variant_options: v?.options ?? null,
                quantity: i.quantity,
                unit_price: lineUnitPrice(i),
                slug: i.product?.slug ?? null,
                images: i.product?.images ?? [],
              };
            }),
            subtotal: result.subtotal,
            shipping: result.shipping,
            total: result.total,
            address: {
              line1: form.line1,
              line2: form.line2,
              city: form.city,
              division: form.division,
              postal_code: form.postal_code,
              country: form.country,
              phone: form.phone,
            },
          },
        },
      }).catch(console.error);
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

  const getImage = (item: any) => {
    const imgs = item.product?.images as string[] | undefined;
    return imgs?.[0] || "/placeholder.svg";
  };

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left — Billing Details */}
        <div className="lg:col-span-2 border border-border rounded-lg p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-medium">Billing details</h1>
            <p className="text-sm text-muted-foreground mt-1">Enter your information once and review the live order summary on the right.</p>
          </div>

          <div className="space-y-2">
            <Label>Full name *</Label>
            <Input placeholder="Customer name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Address line 1 *</Label>
            <Input placeholder="Street address" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} required />
          </div>

          <div className="space-y-2">
            <Label>Address line 2</Label>
            <Input placeholder="Apartment, suite, landmark" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>City / District *</Label>
              <Popover open={cityOpen} onOpenChange={setCityOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" aria-expanded={cityOpen} className="w-full justify-between font-normal">
                    {form.city || "Search city..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search city or district..." />
                    <CommandList>
                      <CommandEmpty>No city found.</CommandEmpty>
                      <CommandGroup>
                        {BD_DISTRICTS.map((city) => (
                          <CommandItem
                            key={city}
                            value={city}
                            onSelect={() => {
                              setForm({ ...form, city });
                              setCityOpen(false);
                            }}
                          >
                            <Check className={cn("mr-2 h-4 w-4", form.city === city ? "opacity-100" : "opacity-0")} />
                            {city}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Division</Label>
              <Select value={form.division} onValueChange={(v) => setForm({ ...form, division: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select division" />
                </SelectTrigger>
                <SelectContent>
                  {BD_DIVISIONS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Postal code *</Label>
              <Input placeholder="Postal code" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Country *</Label>
              <Input value={form.country} disabled />
            </div>
          </div>

          {/* Delivery method */}
          <div className="space-y-3 pt-2">
            <div>
              <Label className="text-base font-medium">Delivery method</Label>
              <p className="text-xs text-muted-foreground mt-1">
                Cash on Delivery is free — you only pay when you receive your order.
              </p>
            </div>
            <div className="space-y-2">
              {paymentMethods.map((m) => {
                const disabled = !m.is_enabled;
                const selected = paymentMethod === m.key;
                return (
                  <button
                    type="button"
                    key={m.id}
                    disabled={disabled}
                    onClick={() => !disabled && setPaymentMethod(m.key)}
                    className={cn(
                      "w-full text-left border rounded-lg p-3 transition-colors",
                      selected && !disabled
                        ? "border-foreground bg-secondary/40"
                        : "border-border hover:bg-secondary/20",
                      disabled && "opacity-50 cursor-not-allowed hover:bg-transparent"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                            selected && !disabled ? "border-foreground" : "border-muted-foreground"
                          )}
                        >
                          {selected && !disabled && <span className="w-2 h-2 rounded-full bg-foreground" />}
                        </span>
                        <span className="text-sm font-medium">{m.label}</span>
                      </div>
                      {disabled && (
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Coming soon
                        </span>
                      )}
                    </div>
                    {m.description && (
                      <p className="text-xs text-muted-foreground mt-2 ml-7">{m.description}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right — Order Summary */}
        <div className="border border-border rounded-lg p-6 h-fit space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-medium">Order summary</h2>

          <div className="space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="flex gap-3 items-start">
                <img
                  src={getImage(item)}
                  alt={item.product?.name || "Product"}
                  className="w-14 h-14 object-cover rounded border border-border"
                  loading="lazy"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.product?.name}</p>
                  {item.variant?.name && (
                    <p className="text-xs text-muted-foreground">{item.variant.name}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <button type="button" className="w-7 h-7 flex items-center justify-center border border-border rounded text-xs" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm w-5 text-center">{item.quantity}</span>
                    <button type="button" className="w-7 h-7 flex items-center justify-center border border-border rounded text-xs" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <button type="button" onClick={() => removeFromCart(item.id)} className="text-muted-foreground hover:text-foreground">
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-medium">৳{(lineUnitPrice(item) * item.quantity).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>৳{cartTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Shipping {cartItems.length > 0 && (
                  <span className="text-xs">({isDhaka ? "Inside Dhaka" : "Outside Dhaka"})</span>
                )}
              </span>
              <span>{shipping === 0 ? "Free" : `৳${shipping}`}</span>
            </div>
            <div className="flex justify-between font-medium text-base border-t border-border pt-3">
              <span>Total</span>
              <span>৳{total.toLocaleString()}</span>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Placing Order..." : `Place order • ৳${total.toLocaleString()}`}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
