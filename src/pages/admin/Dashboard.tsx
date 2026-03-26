import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { format } from "date-fns";

const Dashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [orders, products] = await Promise.all([
        supabase.from("orders").select("id, total, status, created_at").order("created_at", { ascending: false }).limit(10),
        supabase.from("products").select("id", { count: "exact", head: true }),
      ]);
      const totalRevenue = (orders.data ?? []).reduce((sum, o) => sum + Number(o.total), 0);
      return {
        orderCount: orders.data?.length ?? 0,
        totalRevenue,
        productCount: products.count ?? 0,
        recentOrders: orders.data ?? [],
      };
    },
  });

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-8">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="border border-border p-6">
          <p className="text-xs text-muted-foreground uppercase tracking-widest">Total Orders</p>
          <p className="text-3xl font-semibold mt-2">{stats?.orderCount ?? 0}</p>
        </div>
        <div className="border border-border p-6">
          <p className="text-xs text-muted-foreground uppercase tracking-widest">Revenue</p>
          <p className="text-3xl font-semibold mt-2">৳{(stats?.totalRevenue ?? 0).toLocaleString()}</p>
        </div>
        <div className="border border-border p-6">
          <p className="text-xs text-muted-foreground uppercase tracking-widest">Products</p>
          <p className="text-3xl font-semibold mt-2">{stats?.productCount ?? 0}</p>
        </div>
      </div>

      <h3 className="mb-4">Recent Orders</h3>
      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Order</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Status</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Total</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Date</th>
            </tr>
          </thead>
          <tbody>
            {(stats?.recentOrders ?? []).map((o: any) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="p-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td className="p-3">{o.status}</td>
                <td className="p-3 text-right">৳{Number(o.total).toLocaleString()}</td>
                <td className="p-3 text-right text-muted-foreground">{format(new Date(o.created_at), "PP")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
