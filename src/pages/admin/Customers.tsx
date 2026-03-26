import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { format } from "date-fns";

const AdminCustomers = () => {
  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-6">Customers</h1>
      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Name</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Phone</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Joined</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p: any) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="p-3">{p.full_name || "—"}</td>
                <td className="p-3 text-muted-foreground">{p.phone || "—"}</td>
                <td className="p-3 text-right text-muted-foreground">{format(new Date(p.created_at), "PP")}</td>
              </tr>
            ))}
            {profiles.length === 0 && (
              <tr><td colSpan={3} className="p-6 text-center text-muted-foreground">No customers yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default AdminCustomers;
