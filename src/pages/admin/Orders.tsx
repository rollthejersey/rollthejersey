import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format } from "date-fns";
import { Eye } from "lucide-react";

const statuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

const AdminOrders = () => {
  const qc = useQueryClient();
  const [viewing, setViewing] = useState<any>(null);

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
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

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status: status as any }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-6">Orders</h1>
      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Order</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Status</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Total</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Date</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">View</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o: any) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="p-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td className="p-3">
                  <Select value={o.status} onValueChange={(v) => updateStatus(o.id, v)}>
                    <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </td>
                <td className="p-3 text-right">৳{Number(o.total).toLocaleString()}</td>
                <td className="p-3 text-right text-muted-foreground">{format(new Date(o.created_at), "PP")}</td>
                <td className="p-3 text-right">
                  <button onClick={() => setViewing(o)}><Eye className="h-4 w-4 inline" /></button>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No orders yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!viewing} onOpenChange={(v) => !v && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Order #{viewing?.id?.slice(0, 8)}</DialogTitle></DialogHeader>
          <div className="space-y-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="capitalize">{viewing?.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <span>৳{Number(viewing?.total ?? 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span>{viewing && format(new Date(viewing.created_at), "PPp")}</span>
            </div>
            {viewing?.shipping_address && (
              <div>
                <p className="text-muted-foreground mb-1">Shipping Address</p>
                <p>{JSON.stringify(viewing.shipping_address)}</p>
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
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminOrders;
