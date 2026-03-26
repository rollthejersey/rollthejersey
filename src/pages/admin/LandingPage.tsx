import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Save } from "lucide-react";

const AdminLandingPage = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [hero, setHero] = useState({ title: "", subtitle: "", image_url: "", button_text: "", button_link: "" });
  const [split, setSplit] = useState({ title: "", description: "", image_url: "", button_text: "", button_link: "" });
  const [cta, setCta] = useState({ title: "", description: "", button_text: "", button_link: "" });

  const { data: configs } = useQuery({
    queryKey: ["admin-site-config"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("*");
      const map: Record<string, any> = {};
      (data ?? []).forEach((r: any) => { map[r.key] = r.value; });
      return map;
    },
  });

  useEffect(() => {
    if (configs) {
      if (configs.hero) setHero(configs.hero);
      if (configs.split_section) setSplit(configs.split_section);
      if (configs.cta_section) setCta(configs.cta_section);
    }
  }, [configs]);

  const saveConfig = async (key: string, value: any) => {
    const { error } = await (supabase as any).from("site_config").update({ value, updated_at: new Date().toISOString() }).eq("key", key);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Saved!" });
    qc.invalidateQueries({ queryKey: ["admin-site-config"] });
    qc.invalidateQueries({ queryKey: ["site-config"] });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Landing Page</h1>
      <p className="text-sm text-muted-foreground mb-8">Customize your storefront landing page sections</p>

      <div className="space-y-8">
        {/* Hero Section */}
        <div className="border border-border p-6 space-y-4">
          <h3 className="font-medium">Hero Section</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Title</Label><Input value={hero.title} onChange={(e) => setHero({ ...hero, title: e.target.value })} /></div>
            <div><Label>Image URL</Label><Input value={hero.image_url} onChange={(e) => setHero({ ...hero, image_url: e.target.value })} /></div>
          </div>
          <div><Label>Subtitle</Label><Input value={hero.subtitle} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Button Text</Label><Input value={hero.button_text} onChange={(e) => setHero({ ...hero, button_text: e.target.value })} /></div>
            <div><Label>Button Link</Label><Input value={hero.button_link} onChange={(e) => setHero({ ...hero, button_link: e.target.value })} /></div>
          </div>
          {hero.image_url && <img src={hero.image_url} alt="Hero preview" className="w-full max-h-40 object-cover border border-border" />}
          <Button onClick={() => saveConfig("hero", hero)}><Save className="h-4 w-4 mr-2" />Save Hero</Button>
        </div>

        {/* Split Section */}
        <div className="border border-border p-6 space-y-4">
          <h3 className="font-medium">Split Section (50/50)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Title</Label><Input value={split.title} onChange={(e) => setSplit({ ...split, title: e.target.value })} /></div>
            <div><Label>Image URL</Label><Input value={split.image_url} onChange={(e) => setSplit({ ...split, image_url: e.target.value })} /></div>
          </div>
          <div><Label>Description</Label><Textarea value={split.description} onChange={(e) => setSplit({ ...split, description: e.target.value })} rows={3} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Button Text</Label><Input value={split.button_text} onChange={(e) => setSplit({ ...split, button_text: e.target.value })} /></div>
            <div><Label>Button Link</Label><Input value={split.button_link} onChange={(e) => setSplit({ ...split, button_link: e.target.value })} /></div>
          </div>
          <Button onClick={() => saveConfig("split_section", split)}><Save className="h-4 w-4 mr-2" />Save Split Section</Button>
        </div>

        {/* CTA Section */}
        <div className="border border-border p-6 space-y-4">
          <h3 className="font-medium">CTA Section</h3>
          <div><Label>Title</Label><Input value={cta.title} onChange={(e) => setCta({ ...cta, title: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea value={cta.description} onChange={(e) => setCta({ ...cta, description: e.target.value })} rows={3} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Button Text</Label><Input value={cta.button_text} onChange={(e) => setCta({ ...cta, button_text: e.target.value })} /></div>
            <div><Label>Button Link</Label><Input value={cta.button_link} onChange={(e) => setCta({ ...cta, button_link: e.target.value })} /></div>
          </div>
          <Button onClick={() => saveConfig("cta_section", cta)}><Save className="h-4 w-4 mr-2" />Save CTA</Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminLandingPage;
