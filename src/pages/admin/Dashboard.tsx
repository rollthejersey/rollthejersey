import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { format } from "date-fns";
import { Package, DollarSign, FolderOpen, AlertTriangle, ShoppingCart, Users } from "lucide-react";

const Dashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [products, activeProducts, categories, orders, profiles] = await Promise.all([
        supabase.from("products").select("id, stock", { count: "exact" }),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("categories").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id, total, status, created_at").order("created_at", { ascending: false }).limit(10),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
      ]);
      const lowStock = (products.data ?? []).filter((p) => p.stock < 10).length;
      return {
        totalProducts: products.count ?? 0,
        activeProducts: activeProducts.count ?? 0,
        categoryCount: categories.count ?? 0,
        lowStock,
        orderCount: orders.data?.length ?? 0,
        customerCount: profiles.count ?? 0,
        recentOrders: orders.data ?? [],
      };
    },
  });

  const statCards = [
    { label: "Total Products", value: stats?.totalProducts ?? 0, icon: Package },
    { label: "Active Products", value: stats?.activeProducts ?? 0, icon: DollarSign },
    { label: "Categories", value: stats?.categoryCount ?? 0, icon: FolderOpen },
    { label: "Low Stock Items", value: stats?.lowStock ?? 0, icon: AlertTriangle },
    { label: "Total Orders", value: stats?.orderCount ?? 0, icon: ShoppingCart },
    { label: "Customers", value: stats?.customerCount ?? 0, icon: Users },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Overview</h1>
      <p className="text-muted-foreground mb-8 text-base font-normal">Your store at a glance</p>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 mb-10">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="border border-border p-4 sm:p-6 flex items-start justify-between">
              <div className="min-w-0">
                <p className="text-muted-foreground uppercase tracking-widest text-[10px] sm:text-sm font-normal">{card.label}</p>
                <p className="text-2xl sm:text-3xl font-semibold mt-2">{card.value.toLocaleString()}</p>
              </div>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground shrink-0" />
            </div>
          );
        })}
      </div>

      <h3 className="mb-4">Recent Orders</h3>
      <div className="border border-border overflow-x-hidden">
        {/* Mobile card view */}
        <div className="sm:hidden divide-y divide-border">
          {(stats?.recentOrders ?? []).map((o: any) => (
            <div key={o.id} className="p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs">{o.id.slice(0, 8)}</span>
                <span className="text-xs capitalize bg-secondary px-2 py-0.5">{o.status}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>৳{Number(o.total).toLocaleString()}</span>
                <span className="text-muted-foreground text-xs">{format(new Date(o.created_at), "PP")}</span>
              </div>
            </div>
          ))}
          {(stats?.recentOrders ?? []).length === 0 && (
            <p className="p-6 text-center text-muted-foreground font-normal">No orders yet</p>
          )}
        </div>
        {/* Desktop table view */}
        <table className="w-full text-sm hidden sm:table">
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
            {(stats?.recentOrders ?? []).length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground font-normal">No orders yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
