import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { format, subDays, startOfDay } from "date-fns";
import { Package, DollarSign, FolderOpen, AlertTriangle, ShoppingCart, Users, HardDrive } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const Dashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const since = subDays(startOfDay(new Date()), 29).toISOString();
      const [products, activeProducts, categories, orders, profiles, revenueOrders] = await Promise.all([
        supabase.from("products").select("id, stock", { count: "exact" }),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("categories").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id, total, status, created_at").order("created_at", { ascending: false }).limit(10),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase
          .from("orders")
          .select("total, created_at, status")
          .gte("created_at", since)
          .in("status", ["confirmed", "processing", "shipped", "delivered"]),
      ]);
      const lowStock = (products.data ?? []).filter((p) => p.stock < 10).length;

      // Build last 30 days revenue series
      const buckets = new Map<string, number>();
      for (let i = 29; i >= 0; i--) {
        const d = format(subDays(new Date(), i), "yyyy-MM-dd");
        buckets.set(d, 0);
      }
      (revenueOrders.data ?? []).forEach((o: any) => {
        const d = format(new Date(o.created_at), "yyyy-MM-dd");
        if (buckets.has(d)) buckets.set(d, (buckets.get(d) ?? 0) + Number(o.total));
      });
      const revenueSeries = Array.from(buckets.entries()).map(([date, total]) => ({
        date,
        label: format(new Date(date), "MMM d"),
        revenue: Math.round(total),
      }));
      const totalRevenue = revenueSeries.reduce((s, r) => s + r.revenue, 0);

      return {
        totalProducts: products.count ?? 0,
        activeProducts: activeProducts.count ?? 0,
        categoryCount: categories.count ?? 0,
        lowStock,
        orderCount: orders.data?.length ?? 0,
        customerCount: profiles.count ?? 0,
        recentOrders: orders.data ?? [],
        revenueSeries,
        totalRevenue,
      };
    },
  });

  const { data: storage } = useQuery({
    queryKey: ["admin-storage-usage"],
    queryFn: async () => {
      const folders = ["", "products", "hero", "categories", "logos", "avatars"];
      let totalBytes = 0;
      let fileCount = 0;
      for (const folder of folders) {
        const { data } = await supabase.storage.from("media").list(folder, { limit: 1000 });
        if (data) {
          for (const f of data) {
            if (f.name === ".emptyFolderPlaceholder") continue;
            const size = (f.metadata as any)?.size;
            if (typeof size === "number") {
              totalBytes += size;
              fileCount += 1;
            }
          }
        }
      }
      return { totalBytes, fileCount };
    },
    staleTime: 60_000,
  });

  const FREE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB Supabase free tier
  const usedBytes = storage?.totalBytes ?? 0;
  const usedMB = usedBytes / (1024 * 1024);
  const usedPct = Math.min(100, (usedBytes / FREE_LIMIT_BYTES) * 100);
  const formatSize = (b: number) => b >= 1024 * 1024 * 1024
    ? `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`
    : `${(b / 1024 / 1024).toFixed(1)} MB`;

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
                <p className="text-2xl sm:text-3xl mt-2 font-medium">{card.value.toLocaleString()}</p>
              </div>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground shrink-0" />
            </div>
          );
        })}
      </div>

      <div className="border border-border p-4 sm:p-6 mb-10">
        <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
          <div>
            <p className="text-muted-foreground uppercase tracking-widest text-[10px] sm:text-xs flex items-center gap-2">
              <HardDrive className="h-3.5 w-3.5" /> Storage Usage
            </p>
            <p className="text-2xl sm:text-3xl mt-1 font-medium">
              {formatSize(usedBytes)} <span className="text-sm text-muted-foreground">/ 1 GB</span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {storage?.fileCount ?? 0} files · {(100 - usedPct).toFixed(1)}% free · Supabase free tier
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl sm:text-3xl font-medium">{usedPct.toFixed(1)}%</p>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">used</p>
          </div>
        </div>
        <div className="h-2 w-full bg-secondary overflow-hidden">
          <div
            className="h-full transition-all"
            style={{
              width: `${usedPct}%`,
              background: usedPct > 90 ? "hsl(var(--destructive))" : "hsl(var(--foreground))",
            }}
          />
        </div>
        {usedPct > 80 && (
          <p className="text-xs text-destructive mt-3">
            Storage is over 80% full. Consider deleting unused media in the Media admin.
          </p>
        )}
        <p className="text-[11px] text-muted-foreground mt-3">
          Note: this counts only the <code>media</code> bucket. Database rows and edge function bandwidth use separate Supabase quotas not shown here.
        </p>
      </div>

      <div className="border border-border p-4 sm:p-6 mb-10">
        <div className="flex items-start justify-between mb-6 flex-wrap gap-2">
          <div>
            <p className="text-muted-foreground uppercase tracking-widest text-[10px] sm:text-xs">Revenue</p>
            <p className="text-2xl sm:text-3xl mt-1 font-medium">৳{(stats?.totalRevenue ?? 0).toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
          </div>
        </div>
        <div className="h-64 sm:h-80 -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats?.revenueSeries ?? []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--foreground))" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="hsl(var(--muted-foreground))"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `৳${(v / 1000).toFixed(v >= 1000 ? 0 : 1)}k`}
                width={50}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 0,
                  fontSize: 12,
                }}
                formatter={(v: any) => [`৳${Number(v).toLocaleString()}`, "Revenue"]}
                labelStyle={{ color: "hsl(var(--muted-foreground))" }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="hsl(var(--foreground))"
                strokeWidth={2}
                fill="url(#revFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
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
