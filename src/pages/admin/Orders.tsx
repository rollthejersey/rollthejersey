import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { Eye, Search, X, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const statuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

const AdminOrders = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const [viewing, setViewing] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Cancel dialog
  const [cancelDialog, setCancelDialog] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");

  // Internal note
  const [noteDialog, setNoteDialog] = useState<any>(null);
  const [newNote, setNewNote] = useState("");

  // Delete dialog
  const [deleteDialog, setDeleteDialog] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      // Get orders
      const { data: ordersData, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      const orders = ordersData ?? [];
      
      // Get profiles for customer info
      const userIds = [...new Set(orders.map((o: any) => o.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name, phone").in("user_id", userIds.length > 0 ? userIds : ["none"]);
      const profileMap: Record<string, any> = {};
      (profiles ?? []).forEach((p: any) => { profileMap[p.user_id] = p; });
      
      return orders.map((o: any) => ({ ...o, profile: profileMap[o.user_id] ?? null }));
    },
  });

  const { data: orderItems = [] } = useQuery({
    queryKey: ["admin-order-items", viewing?.id],
    enabled: !!viewing,
    queryFn: async () => {
      const { data, error } = await supabase.from("order_items").select("*, product:products(name)").eq("order_id", viewing.id);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: orderNotes = [] } = useQuery({
    queryKey: ["admin-order-notes", viewing?.id],
    enabled: !!viewing,
    queryFn: async () => {
      const { data } = await (supabase as any).from("order_notes").select("*").eq("order_id", viewing.id).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const filtered = orders.filter((o: any) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      const name = (o.profile?.full_name ?? "").toLowerCase();
      const phone = (o.profile?.phone ?? "");
      return o.id.includes(s) || name.includes(s) || phone.includes(s);
    }
    return true;
  });

  // Fetch order items + product images + variant size/options to build a
  // receipt-style email payload identical to the original confirmation.
  const buildReceiptData = async (orderId: string) => {
    const { data: order } = await supabase
      .from("orders")
      .select("total")
      .eq("id", orderId)
      .single();
    const { data: items } = await supabase
      .from("order_items")
      .select("quantity, unit_price, variant_id, product:products(name, slug, images)")
      .eq("order_id", orderId);
    const variantIds = (items ?? []).map((i: any) => i.variant_id).filter(Boolean);
    let variantMap: Record<string, { name: string; options: any }> = {};
    if (variantIds.length) {
      const { data: variants } = await supabase
        .from("product_variants")
        .select("id, name, options")
        .in("id", variantIds);
      (variants ?? []).forEach((v: any) => { variantMap[v.id] = { name: v.name, options: v.options }; });
    }
    const mapped = (items ?? []).map((i: any) => {
      const v = i.variant_id ? variantMap[i.variant_id] : null;
      return {
        name: i.product?.name ?? "Item",
        size: v?.name ?? null,
        variant_options: v?.options ?? null,
        quantity: i.quantity,
        unit_price: i.unit_price ?? 0,
        slug: i.product?.slug ?? null,
        images: i.product?.images ?? [],
      };
    });
    const subtotal = mapped.reduce((s: number, i: any) => s + (i.unit_price || 0) * (i.quantity || 1), 0);
    const total = order?.total ?? subtotal;
    const shipping = Math.max(0, total - subtotal);
    return { items: mapped, subtotal, shipping, total };
  };

  const updateStatus = async (id: string, status: string) => {
    if (status === "cancelled") {
      setCancelDialog(orders.find((o: any) => o.id === id));
      return;
    }
    await supabase.from("orders").update({ status: status as any }).eq("id", id);
    // Send status update email to customer ONLY for pending or confirmed
    try {
      if (status !== "pending" && status !== "confirmed") {
        qc.invalidateQueries({ queryKey: ["admin-orders"] });
        return;
      }
      const order = orders.find((o: any) => o.id === id);
      const customerEmail = (order?.shipping_address as any)?.email;
      if (customerEmail) {
        const receipt = await buildReceiptData(id);
        supabase.functions.invoke("send-email", {
          body: {
            template: "order-status",
            to: customerEmail,
            data: {
              customerName: order?.profile?.full_name || (order?.shipping_address as any)?.full_name || "",
              orderId: id,
              status,
              items: receipt.items,
              subtotal: receipt.subtotal,
              shipping: receipt.shipping,
              total: receipt.total,
            },
          },
        }).catch(console.error);
      }
    } catch (e) { console.error(e); }
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  const handleCancel = async () => {
    if (!cancelDialog || !cancelReason.trim()) {
      toast({ title: "Please provide a cancellation reason", variant: "destructive" });
      return;
    }
    await supabase.from("orders").update({
      status: "cancelled" as any,
      cancel_reason: cancelReason,
      cancel_note: cancelNote,
    } as any).eq("id", cancelDialog.id);

    await (supabase as any).from("order_cancellations").insert({
      order_id: cancelDialog.id,
      reason: cancelReason,
      internal_note: cancelNote || null,
      cancelled_by: user!.id,
    });
    // Send cancellation email
    try {
      const customerEmail = (cancelDialog.shipping_address as any)?.email;
      if (customerEmail) {
        const receipt = await buildReceiptData(cancelDialog.id);
        supabase.functions.invoke("send-email", {
          body: {
            template: "order-status",
            to: customerEmail,
            data: {
              customerName: cancelDialog?.profile?.full_name || (cancelDialog.shipping_address as any)?.full_name || "",
              orderId: cancelDialog.id,
              status: "cancelled",
              note: cancelReason,
              items: receipt.items,
              subtotal: receipt.subtotal,
              shipping: receipt.shipping,
              total: receipt.total,
            },
          },
        }).catch(console.error);
      }
    } catch (e) { console.error(e); }

    toast({ title: "Order cancelled" });
    setCancelDialog(null);
    setCancelReason("");
    setCancelNote("");
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  const addNote = async () => {
    if (!noteDialog || !newNote.trim()) return;
    await (supabase as any).from("order_notes").insert({
      order_id: noteDialog.id,
      note: newNote,
      created_by: user!.id,
    });
    toast({ title: "Note added" });
    setNewNote("");
    setNoteDialog(null);
    qc.invalidateQueries({ queryKey: ["admin-order-notes"] });
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    const { error } = await supabase.rpc("delete_order", { _order_id: deleteDialog.id });
    setDeleting(false);
    if (error) {
      toast({ title: "Failed to delete order", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Order deleted" });
    setDeleteDialog(null);
    if (viewing?.id === deleteDialog.id) setViewing(null);
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  const formatAddress = (addr: any) => {
    if (!addr) return "—";
    if (typeof addr === "string") return addr;
    return [addr.line1, addr.line2, addr.city, addr.country, addr.postal_code].filter(Boolean).join(", ");
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Orders</h1>
      <p className="text-sm text-muted-foreground mb-6 font-normal">Manage customer orders</p>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by ID, name, phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {statuses.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border overflow-x-auto">
        <table className="w-full text-sm min-w-[800px]">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Order</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Customer</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Phone</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Address</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Status</th>
               <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Total</th>
               <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Date</th>
               <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o: any) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="p-3 font-sans text-sm font-normal">{o.id.slice(0, 8)}</td>
                <td className="p-3 font-normal">{o.profile?.full_name ?? "—"}</td>
                <td className="p-3 text-muted-foreground font-normal">{o.profile?.phone ?? "—"}</td>
                <td className="p-3 text-muted-foreground text-xs max-w-[150px] truncate font-normal">{formatAddress(o.shipping_address)}</td>
                <td className="p-3 font-normal">
                  <Select value={o.status} onValueChange={(v) => updateStatus(o.id, v)}>
                    <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </td>
                <td className="p-3 text-right font-normal">৳{Number(o.total).toLocaleString()}</td>
                <td className="p-3 text-right text-muted-foreground font-normal">{format(new Date(o.created_at), "PP")}</td>
                <td className="p-3 text-right font-normal">
                  <div className="inline-flex items-center gap-3">
                    <button onClick={() => setViewing(o)} aria-label="View order" className="hover:text-primary transition-colors">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteDialog(o)}
                      aria-label="Delete order"
                      className="text-destructive hover:opacity-70 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">No orders found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail */}
      <Dialog open={!!viewing} onOpenChange={(v) => !v && setViewing(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Order #{viewing?.id?.slice(0, 8)}</DialogTitle></DialogHeader>
          {viewing && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-y-2">
                <span className="text-muted-foreground">Status</span>
                <span className="capitalize text-right">{viewing.status}</span>
                <span className="text-muted-foreground">Total</span>
                <span className="text-right">৳{Number(viewing.total).toLocaleString()}</span>
                <span className="text-muted-foreground">Payment</span>
                <span className="text-right capitalize">{viewing.payment_method ?? "cod"}</span>
                <span className="text-muted-foreground">Date</span>
                <span className="text-right">{format(new Date(viewing.created_at), "PPp")}</span>
                <span className="text-muted-foreground">Customer</span>
                <span className="text-right">{viewing.profile?.full_name ?? "—"}</span>
              </div>

              {viewing.shipping_address && (
                <div>
                  <p className="text-muted-foreground mb-1">Shipping Address</p>
                  <p className="text-xs">{formatAddress(viewing.shipping_address)}</p>
                </div>
              )}

              {viewing.cancel_reason && (
                <div className="p-3 border border-destructive/30 bg-destructive/5">
                  <p className="text-xs font-medium text-destructive mb-1">Cancellation Reason</p>
                  <p className="text-xs">{viewing.cancel_reason}</p>
                  {viewing.cancel_note && <p className="text-xs text-muted-foreground mt-1">Note: {viewing.cancel_note}</p>}
                </div>
              )}

              <div>
                <p className="text-muted-foreground mb-2">Items</p>
                {orderItems.map((item: any) => (
                  <div key={item.id} className="flex justify-between py-1 border-b border-border last:border-0">
                    <span>{item.product?.name ?? "Unknown"} × {item.quantity}</span>
                    <span>৳{Number(item.unit_price * item.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              {/* Notes */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-muted-foreground">Internal Notes</p>
                  <Button size="sm" variant="outline" onClick={() => setNoteDialog(viewing)}>Add Note</Button>
                </div>
                {orderNotes.map((n: any) => (
                  <div key={n.id} className="border border-border p-2 mb-1 text-xs">
                    <p>{n.note}</p>
                    <p className="text-muted-foreground mt-1">{format(new Date(n.created_at), "PPp")}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={!!cancelDialog} onOpenChange={(v) => !v && setCancelDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancel Order #{cancelDialog?.id?.slice(0, 8)}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Cancellation Reason *</Label>
              <Textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Required: Why is this order being cancelled?" rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Internal Note (optional)</Label>
              <Textarea value={cancelNote} onChange={(e) => setCancelNote(e.target.value)} placeholder="Optional internal note..." rows={2} />
            </div>
            <Button onClick={handleCancel} variant="destructive" className="w-full">Confirm Cancellation</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Note Dialog */}
      <Dialog open={!!noteDialog} onOpenChange={(v) => !v && setNoteDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Internal Note</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Textarea value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Write a note..." rows={3} />
            <Button onClick={addNote} className="w-full">Add Note</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Order Dialog */}
      <Dialog open={!!deleteDialog} onOpenChange={(v) => !v && setDeleteDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Order #{deleteDialog?.id?.slice(0, 8)}?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will permanently remove the order, its items, notes and cancellation records from the database. This action cannot be undone.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteDialog(null)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="destructive" className="flex-1" onClick={handleDelete} disabled={deleting}>
                {deleting ? "Deleting..." : "Delete forever"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminOrders;
