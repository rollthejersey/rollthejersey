import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const AdminBrands = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [name, setName] = useState("");

  const { data: brands = [] } = useQuery({
    queryKey: ["admin-brands"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("brand").not("brand", "is", null);
      const unique = [...new Set((data ?? []).map((p: any) => p.brand).filter(Boolean))].sort();
      return unique as string[];
    },
  });

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-6">Brands</h1>
      <p className="text-sm text-muted-foreground mb-6">Brands are derived from the product "brand" field. Set them when creating products.</p>
      <div className="border border-border divide-y divide-border">
        {brands.map((b) => (
          <div key={b} className="p-4 flex items-center justify-between">
            <span className="text-sm">{b}</span>
          </div>
        ))}
        {brands.length === 0 && (
          <div className="p-6 text-center text-muted-foreground text-sm">No brands found. Add a brand when creating a product.</div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminBrands;
