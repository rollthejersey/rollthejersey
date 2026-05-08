import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const AdminPaymentMethods = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: methods = [] } = useQuery({
    queryKey: ["admin-payment-methods"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("payment_methods")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const update = async (id: string, patch: any) => {
    const { error } = await (supabase as any).from("payment_methods").update(patch).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    qc.invalidateQueries({ queryKey: ["admin-payment-methods"] });
    qc.invalidateQueries({ queryKey: ["payment-methods"] });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-semibold mb-2">Payment Methods</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Activate, deactivate, or rename the payment options shown to customers at checkout.
      </p>

      <div className="space-y-4 max-w-2xl">
        {methods.map((m: any) => (
          <div key={m.id} className="border border-border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">{m.key}</div>
              <div className="flex items-center gap-2">
                <Label htmlFor={`enabled-${m.id}`} className="text-sm">
                  {m.is_enabled ? "Active" : "Disabled"}
                </Label>
                <Switch
                  id={`enabled-${m.id}`}
                  checked={m.is_enabled}
                  onCheckedChange={(v) => update(m.id, { is_enabled: v })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Label</Label>
              <Input
                defaultValue={m.label}
                onBlur={(e) => e.target.value !== m.label && update(m.id, { label: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                defaultValue={m.description ?? ""}
                onBlur={(e) => e.target.value !== (m.description ?? "") && update(m.id, { description: e.target.value })}
              />
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminPaymentMethods;
