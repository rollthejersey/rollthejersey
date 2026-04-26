import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";

const FAQAdmin = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");
  const [newScope, setNewScope] = useState<"home" | "category" | "global">("home");
  const [newCategorySlug, setNewCategorySlug] = useState("");

  const { data: faqs = [] } = useQuery({
    queryKey: ["admin-faqs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faqs")
        .select("*")
        .order("scope", { ascending: true })
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin-faq-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("slug,name").order("name");
      return data ?? [];
    },
  });

  const addFAQ = async () => {
    if (!newQ.trim() || !newA.trim()) {
      toast({ title: "Question and answer required", variant: "destructive" });
      return;
    }
    if (newScope === "category" && !newCategorySlug) {
      toast({ title: "Pick a category", variant: "destructive" });
      return;
    }
    const sameScope = faqs.filter((f: any) => f.scope === newScope);
    const { error } = await supabase.from("faqs").insert({
      question: newQ.trim(),
      answer: newA.trim(),
      scope: newScope,
      category_slug: newScope === "category" ? newCategorySlug : null,
      sort_order: sameScope.length,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    setNewQ("");
    setNewA("");
    setNewCategorySlug("");
    qc.invalidateQueries({ queryKey: ["admin-faqs"] });
    qc.invalidateQueries({ queryKey: ["faqs"] });
    toast({ title: "FAQ added" });
  };

  const update = async (id: string, patch: Partial<{ question: string; answer: string; is_active: boolean; scope: string; category_slug: string | null; sort_order: number }>) => {
    await supabase.from("faqs").update(patch).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-faqs"] });
    qc.invalidateQueries({ queryKey: ["faqs"] });
  };

  const remove = async (id: string) => {
    await supabase.from("faqs").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-faqs"] });
    qc.invalidateQueries({ queryKey: ["faqs"] });
    toast({ title: "FAQ deleted" });
  };

  const move = async (faq: any, dir: "up" | "down") => {
    const sameScope = [...faqs]
      .filter((f: any) => f.scope === faq.scope && f.category_slug === faq.category_slug)
      .sort((a: any, b: any) => a.sort_order - b.sort_order);
    const idx = sameScope.findIndex((f: any) => f.id === faq.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sameScope.length) return;
    const a = sameScope[idx];
    const b = sameScope[swapIdx];
    await Promise.all([
      supabase.from("faqs").update({ sort_order: b.sort_order }).eq("id", a.id),
      supabase.from("faqs").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    qc.invalidateQueries({ queryKey: ["admin-faqs"] });
    qc.invalidateQueries({ queryKey: ["faqs"] });
  };

  // Group by scope+category for display
  const groups = faqs.reduce((acc: Record<string, any[]>, f: any) => {
    const key = f.scope === "category" ? `category:${f.category_slug}` : f.scope;
    (acc[key] ||= []).push(f);
    return acc;
  }, {});

  const groupLabel = (key: string) => {
    if (key === "home") return "Homepage";
    if (key === "global") return "Global (every FAQ-enabled page)";
    if (key.startsWith("category:")) {
      const slug = key.split(":")[1];
      const c = (categories as any[]).find((c) => c.slug === slug);
      return `Category — ${c?.name ?? slug}`;
    }
    return key;
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">FAQs</h1>
      <p className="text-muted-foreground mb-8 text-base font-normal">
        Manage FAQ entries shown on the homepage and category pages. Each FAQ also generates FAQPage structured data for SEO.
      </p>

      <div className="border border-border p-5 mb-8 space-y-3">
        <h2 className="text-sm uppercase tracking-wide font-medium">Add new FAQ</h2>
        <Input
          placeholder="Question (e.g. Do you ship outside Bangladesh?)"
          value={newQ}
          onChange={(e) => setNewQ(e.target.value)}
        />
        <Textarea
          placeholder="Answer…"
          value={newA}
          onChange={(e) => setNewA(e.target.value)}
          rows={3}
        />
        <div className="flex flex-col md:flex-row gap-3">
          <Select value={newScope} onValueChange={(v: any) => setNewScope(v)}>
            <SelectTrigger className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="home">Homepage</SelectItem>
              <SelectItem value="category">Specific category</SelectItem>
              <SelectItem value="global">Global (all pages)</SelectItem>
            </SelectContent>
          </Select>
          {newScope === "category" && (
            <Select value={newCategorySlug} onValueChange={setNewCategorySlug}>
              <SelectTrigger className="md:w-64">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {(categories as any[]).map((c) => (
                  <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button onClick={addFAQ} className="md:ml-auto">
            <Plus className="h-4 w-4 mr-2" /> Add FAQ
          </Button>
        </div>
      </div>

      {Object.keys(groups).length === 0 && (
        <p className="text-muted-foreground font-normal">No FAQs yet.</p>
      )}

      {Object.entries(groups).map(([key, list]) => (
        <div key={key} className="mb-8">
          <h2 className="text-sm uppercase tracking-wide font-medium mb-3">{groupLabel(key)}</h2>
          <div className="border border-border">
            {(list as any[])
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((f, i, arr) => (
                <div key={f.id} className="border-b border-border last:border-0 p-4 flex gap-3">
                  <div className="flex flex-col gap-0.5 pt-1">
                    <button onClick={() => move(f, "up")} disabled={i === 0} className="p-0.5 hover:bg-secondary/50 disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3 w-3" /></button>
                    <button onClick={() => move(f, "down")} disabled={i === arr.length - 1} className="p-0.5 hover:bg-secondary/50 disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3 w-3" /></button>
                  </div>
                  <div className="flex-1 space-y-2">
                    <Input
                      defaultValue={f.question}
                      onBlur={(e) => e.target.value !== f.question && update(f.id, { question: e.target.value })}
                      className="font-medium"
                    />
                    <Textarea
                      defaultValue={f.answer}
                      rows={2}
                      onBlur={(e) => e.target.value !== f.answer && update(f.id, { answer: e.target.value })}
                      className="font-normal text-sm"
                    />
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Switch checked={f.is_active} onCheckedChange={(v) => update(f.id, { is_active: v })} />
                    <Button variant="ghost" size="icon" onClick={() => remove(f.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </AdminLayout>
  );
};

export default FAQAdmin;