import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";

const Notices = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [newText, setNewText] = useState("");

  const { data: notices = [] } = useQuery({
    queryKey: ["admin-notices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const addNotice = async () => {
    if (!newText.trim()) return;
    const { error } = await supabase
      .from("notices")
      .insert({ text: newText.trim(), sort_order: notices.length });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    setNewText("");
    qc.invalidateQueries({ queryKey: ["admin-notices"] });
    toast({ title: "Notice added" });
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("notices").update({ is_active: !current }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-notices"] });
  };

  const deleteNotice = async (id: string) => {
    await supabase.from("notices").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-notices"] });
    toast({ title: "Notice deleted" });
  };

  const updateText = async (id: string, text: string) => {
    await supabase.from("notices").update({ text }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-notices"] });
  };

  const moveNotice = async (notice: any, dir: "up" | "down") => {
    const sorted = [...notices].sort((a: any, b: any) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((n: any) => n.id === notice.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[swapIdx];
    await Promise.all([
      supabase.from("notices").update({ sort_order: b.sort_order }).eq("id", a.id),
      supabase.from("notices").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    qc.invalidateQueries({ queryKey: ["admin-notices"] });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Notices</h1>
      <p className="text-muted-foreground mb-8 text-base font-normal">
        Manage announcement bar notices shown at the top of your store
      </p>

      <div className="flex gap-3 mb-6">
        <Input
          placeholder="Enter notice text…"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addNotice()}
          className="flex-1"
        />
        <Button onClick={addNotice}>
          <Plus className="h-4 w-4 mr-2" /> Add
        </Button>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide w-16">Order</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Notice Text</th>
              <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide w-24">Active</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide w-20">Actions</th>
            </tr>
          </thead>
          <tbody>
            {notices.map((n: any, i: number) => (
              <tr key={n.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  <div className="flex flex-col gap-0.5">
                    <button onClick={() => moveNotice(n, "up")} disabled={i === 0} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3 w-3" /></button>
                    <button onClick={() => moveNotice(n, "down")} disabled={i === notices.length - 1} className="p-0.5 hover:bg-secondary/50 transition-colors disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3 w-3" /></button>
                  </div>
                </td>
                <td className="p-3">
                  <Input
                    defaultValue={n.text}
                    onBlur={(e) => {
                      if (e.target.value !== n.text) updateText(n.id, e.target.value);
                    }}
                    className="border-0 bg-transparent p-0 h-auto focus-visible:ring-0 font-normal"
                  />
                </td>
                <td className="p-3 text-center">
                  <Switch checked={n.is_active} onCheckedChange={() => toggleActive(n.id, n.is_active)} />
                </td>
                <td className="p-3 text-right">
                  <Button variant="ghost" size="icon" onClick={() => deleteNotice(n.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {notices.length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-muted-foreground font-normal">
                  No notices yet. Add one above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default Notices;
