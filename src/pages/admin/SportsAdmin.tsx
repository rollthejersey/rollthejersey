import { useEffect, useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus } from "lucide-react";

type SportRow = {
  id: string;
  slug: string;
  name: string;
  label: string;
  api_provider: string;
  api_host: string;
  default_endpoint: string;
  default_params: any;
  icon: string | null;
  enabled: boolean;
  widget_enabled: boolean;
  sort_order: number;
};

const SportsAdmin = () => {
  const { toast } = useToast();
  const [sports, setSports] = useState<SportRow[]>([]);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [editKey, setEditKey] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data: s } = await supabase.from("sports" as any).select("*").order("sort_order");
    const { data: k } = await supabase.from("sports_api_keys" as any).select("*");
    setSports((s as any) || []);
    const map: Record<string, string> = {};
    ((k as any) || []).forEach((r: any) => (map[r.provider] = r.api_key));
    setKeys(map);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const saveSport = async (row: SportRow) => {
    const { id, ...rest } = row;
    const payload = {
      ...rest,
      default_params:
        typeof rest.default_params === "string"
          ? JSON.parse(rest.default_params || "{}")
          : rest.default_params || {},
    };
    const { error } = await supabase.from("sports" as any).update(payload).eq("id", id);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else toast({ title: "Saved" });
    load();
  };

  const addSport = async () => {
    const slug = prompt("Slug (e.g. basketball)");
    if (!slug) return;
    const { error } = await supabase.from("sports" as any).insert({
      slug,
      name: slug,
      label: slug.toUpperCase(),
      api_provider: `api-${slug}`,
      api_host: `v1.${slug}.api-sports.io`,
      default_endpoint: "",
      default_params: {},
      enabled: false,
      widget_enabled: false,
      sort_order: sports.length + 1,
    } as any);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else load();
  };

  const deleteSport = async (id: string) => {
    if (!confirm("Delete this sport?")) return;
    await supabase.from("sports" as any).delete().eq("id", id);
    load();
  };

  const saveKey = async (provider: string) => {
    const value = editKey[provider];
    if (!value) return;
    const { data: existing } = await supabase
      .from("sports_api_keys" as any)
      .select("id")
      .eq("provider", provider)
      .maybeSingle();
    if (existing) {
      await supabase.from("sports_api_keys" as any).update({ api_key: value }).eq("provider", provider);
    } else {
      await supabase.from("sports_api_keys" as any).insert({ provider, api_key: value } as any);
    }
    toast({ title: "API key saved" });
    setEditKey((p) => ({ ...p, [provider]: "" }));
    load();
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl uppercase tracking-widest">Sports Updates</h1>
        <Button onClick={addSport}><Plus className="h-4 w-4 mr-2" />Add Sport</Button>
      </div>

      {loading ? <p>Loading…</p> : (
        <div className="space-y-6">
          {sports.map((row) => (
            <div key={row.id} className="border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium">{row.icon} {row.label}</h2>
                <Button variant="ghost" size="icon" onClick={() => deleteSport(row.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div><Label>Slug</Label><Input value={row.slug} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, slug:e.target.value}:s))} /></div>
                <div><Label>Display Label</Label><Input value={row.label} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, label:e.target.value}:s))} /></div>
                <div><Label>Icon</Label><Input value={row.icon || ""} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, icon:e.target.value}:s))} /></div>
                <div><Label>Sort Order</Label><Input type="number" value={row.sort_order} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, sort_order:Number(e.target.value)}:s))} /></div>
                <div><Label>API Provider</Label><Input value={row.api_provider} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, api_provider:e.target.value}:s))} /></div>
                <div><Label>API Host</Label><Input value={row.api_host} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, api_host:e.target.value}:s))} /></div>
                <div><Label>Default Endpoint</Label><Input value={row.default_endpoint} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, default_endpoint:e.target.value}:s))} /></div>
                <div><Label>Default Params (JSON)</Label><Input value={typeof row.default_params === "string" ? row.default_params : JSON.stringify(row.default_params)} onChange={(e) => setSports(p => p.map(s => s.id===row.id?{...s, default_params:e.target.value}:s))} /></div>
              </div>
              <div className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-2"><Switch checked={row.enabled} onCheckedChange={(v) => setSports(p => p.map(s => s.id===row.id?{...s, enabled:v}:s))} /><Label>Enabled</Label></div>
                <div className="flex items-center gap-2"><Switch checked={row.widget_enabled} onCheckedChange={(v) => setSports(p => p.map(s => s.id===row.id?{...s, widget_enabled:v}:s))} /><Label>Floating Widget</Label></div>
                <Button onClick={() => saveSport(row)} className="ml-auto">Save</Button>
              </div>
              <div className="border-t border-border pt-3 mt-3">
                <Label>API Key for {row.api_provider}</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type="password"
                    placeholder={keys[row.api_provider] ? "•••••• (set)" : "Not set"}
                    value={editKey[row.api_provider] || ""}
                    onChange={(e) => setEditKey((p) => ({ ...p, [row.api_provider]: e.target.value }))}
                  />
                  <Button onClick={() => saveKey(row.api_provider)} disabled={!editKey[row.api_provider]}>Save Key</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};

export default SportsAdmin;