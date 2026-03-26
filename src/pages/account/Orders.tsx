import { useOrders } from "@/hooks/useOrders";
import AccountLayout from "./AccountLayout";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

const statusColors: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  confirmed: "bg-foreground text-background",
  processing: "bg-foreground text-background",
  shipped: "bg-foreground text-background",
  delivered: "bg-foreground text-background",
  cancelled: "bg-destructive text-destructive-foreground",
};

const Orders = () => {
  const { orders, isLoading } = useOrders();

  return (
    <AccountLayout>
      <h2 className="mb-6">Orders</h2>
      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 bg-secondary animate-pulse" />)}</div>
      ) : orders.length === 0 ? (
        <p className="text-muted-foreground font-light">No orders yet.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order: any) => (
            <div key={order.id} className="border border-border p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-mono">{order.id.slice(0, 8)}</span>
                <Badge className={statusColors[order.status] ?? ""} variant="secondary">{order.status}</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-light">{format(new Date(order.created_at), "PPP")}</span>
                <span className="font-medium">৳{Number(order.total).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </AccountLayout>
  );
};

export default Orders;
