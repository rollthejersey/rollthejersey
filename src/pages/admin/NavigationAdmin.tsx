import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, GripVertical } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Save } from "lucide-react";

const AdminNavigation = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [links, setLinks] = useState<{ label: string; url: string }[]>([]);

  const { data: config } = useQuery({
    queryKey: ["site-config", "nav_links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_links").single();
      return data?.value ?? [];
    },
  });

  useEffect(() => {
    if (config) setLinks(config);
  }, [config]);

  const addLink = () => setLinks([...links, { label: "", url: "" }]);
  const removeLink = (i: number) => setLinks(links.filter((_, idx) => idx !== i));
  const updateLink = (i: number, field: string, val: string) => {
    const updated = [...links];
    (updated[i] as any)[field] = val;
    setLinks(updated);
  };

  const handleSave = async () => {
    const filtered = links.filter((l) => l.label && l.url);
    const { error } = await (supabase as any).from("site_config").upsert({ key: "nav_links", value: filtered, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Navigation saved!" });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_links"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Navigation</h1>
          <p className="text-sm text-muted-foreground">Manage your store navigation menu links</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addLink}><Plus className="h-4 w-4 mr-2" />Add Link</Button>
          <Button onClick={handleSave}><Save className="h-4 w-4 mr-2" />Save</Button>
        </div>
      </div>

      <div className="border border-border divide-y divide-border">
        {links.map((link, i) => (
          <div key={i} className="p-4 flex items-center gap-4">
            <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex-1 grid grid-cols-2 gap-4">
              <div><Label className="text-xs">Label</Label><Input value={link.label} onChange={(e) => updateLink(i, "label", e.target.value)} placeholder="e.g. Football" /></div>
              <div><Label className="text-xs">URL</Label><Input value={link.url} onChange={(e) => updateLink(i, "url", e.target.value)} placeholder="e.g. /category/football" /></div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => removeLink(i)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        {links.length === 0 && (
          <div className="p-6 text-center text-muted-foreground text-sm">No navigation links. Add one above.</div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminNavigation;
