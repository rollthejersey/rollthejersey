import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Save } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";

interface FooterLink { label: string; url: string; }
interface FooterSection { title: string; links: FooterLink[]; }

const AdminFooter = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [sections, setSections] = useState<FooterSection[]>([]);
  const [logoUrl, setLogoUrl] = useState("");

  const { data: config } = useQuery({
    queryKey: ["site-config", "footer_sections"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "footer_sections").single();
      return data?.value ?? [];
    },
  });

  const { data: logoConfig } = useQuery({
    queryKey: ["site-config", "footer_logo"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "footer_logo").single();
      return data?.value ?? "";
    },
  });

  useEffect(() => { if (config) setSections(config); }, [config]);
  useEffect(() => { if (logoConfig) setLogoUrl(logoConfig); }, [logoConfig]);

  const addSection = () => setSections([...sections, { title: "", links: [] }]);
  const removeSection = (i: number) => setSections(sections.filter((_, idx) => idx !== i));
  const updateSectionTitle = (i: number, title: string) => {
    const u = [...sections]; u[i] = { ...u[i], title }; setSections(u);
  };
  const addLink = (si: number) => {
    const u = [...sections]; u[si] = { ...u[si], links: [...u[si].links, { label: "", url: "" }] }; setSections(u);
  };
  const removeLink = (si: number, li: number) => {
    const u = [...sections]; u[si] = { ...u[si], links: u[si].links.filter((_, idx) => idx !== li) }; setSections(u);
  };
  const updateLink = (si: number, li: number, field: string, val: string) => {
    const u = [...sections]; const links = [...u[si].links]; (links[li] as any)[field] = val; u[si] = { ...u[si], links }; setSections(u);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const { error: e1 } = await (supabase as any).from("site_config").upsert({ key: "footer_sections", value: sections, updated_at: now }, { onConflict: "key" });
    const { error: e2 } = await (supabase as any).from("site_config").upsert({ key: "footer_logo", value: logoUrl, updated_at: now }, { onConflict: "key" });
    const error = e1 || e2;
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Footer saved!" });
    qc.invalidateQueries({ queryKey: ["site-config"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Footer</h1>
          <p className="text-sm text-muted-foreground">Customize your store footer sections and links</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addSection}><Plus className="h-4 w-4 mr-2" />Add Section</Button>
          <Button onClick={handleSave}><Save className="h-4 w-4 mr-2" />Save</Button>
        </div>
      </div>

      {/* Logo URL */}
      <div className="border border-border p-6 space-y-2 mb-6">
        <Label className="text-xs uppercase tracking-wider">Footer Logo URL</Label>
        <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://... or leave empty for text" />
        <p className="text-xs text-muted-foreground">Paste a logo image URL. Leave empty to show store name as text.</p>
      </div>

      <div className="space-y-6">
        {sections.map((section, si) => (
          <div key={si} className="border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <Label className="text-xs">Section Title</Label>
                <Input value={section.title} onChange={(e) => updateSectionTitle(si, e.target.value)} placeholder="e.g. Shop" />
              </div>
              <Button variant="ghost" size="icon" onClick={() => removeSection(si)}><Trash2 className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2">
              {section.links.map((link, li) => (
                <div key={li} className="flex items-center gap-3">
                  <Input value={link.label} onChange={(e) => updateLink(si, li, "label", e.target.value)} placeholder="Label" className="flex-1" />
                  <Input value={link.url} onChange={(e) => updateLink(si, li, "url", e.target.value)} placeholder="URL" className="flex-1" />
                  <Button variant="ghost" size="icon" onClick={() => removeLink(si, li)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => addLink(si)}><Plus className="h-3 w-3 mr-1" />Add Link</Button>
            </div>
          </div>
        ))}
        {sections.length === 0 && (
          <div className="border border-border p-6 text-center text-muted-foreground text-sm">No footer sections. Add one above.</div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminFooter;
