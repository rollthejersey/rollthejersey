import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MultiImageUpload from "@/components/admin/MultiImageUpload";
import { useCategories } from "@/hooks/useProducts";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

const slugify = (text: string) =>
  text.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-");

const ProductEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: categories = [] } = useCategories();

  const { data: brands = [] } = useQuery({
    queryKey: ["admin-brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("brands").select("*").order("name");
      if (error) throw error;
      return data as { id: string; name: string }[];
    },
  });

  // Fetch leagues from site_config
  const { data: leagues = [] } = useQuery({
    queryKey: ["admin-leagues-list"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "landing_leagues")
        .single();
      return (data?.value as { name: string; slug: string; logo: string }[]) ?? [];
    },
  });

  const isNew = id === "new";

  const [form, setForm] = useState({
    name: "", slug: "", brand: "", price: "", compare_price: "", stock: "",
    category_id: "", league: "", description: "", is_active: true, images: [] as string[],
  });
  const [sizes, setSizes] = useState<string[]>([]);
  const [sizeInput, setSizeInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [autoSlug, setAutoSlug] = useState(true);

  const { data: product } = useQuery({
    queryKey: ["admin-product", id],
    enabled: !isNew && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name, slug: product.slug, brand: product.brand ?? "",
        price: String(product.price), compare_price: String(product.compare_price ?? ""),
        stock: String(product.stock), category_id: product.category_id ?? "",
        league: (product as any).league ?? "",
        description: product.description ?? "", is_active: product.is_active,
        images: Array.isArray(product.images) ? (product.images as string[]) : [],
      });
      setAutoSlug(false);
    }
  }, [product]);

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    const next = { ...form, name };
    if (autoSlug || isNew) {
      next.slug = slugify(name);
    }
    setForm(next);
  };

  const addSize = () => {
    if (sizeInput.trim()) {
      setSizes([...sizes, sizeInput.trim()]);
      setSizeInput("");
    }
  };
  const removeSize = (i: number) => setSizes(sizes.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      name: form.name, slug: form.slug, brand: form.brand || null,
      price: Number(form.price), compare_price: form.compare_price ? Number(form.compare_price) : null,
      stock: Number(form.stock), category_id: form.category_id || null,
      description: form.description || null, is_active: form.is_active,
      images: form.images.filter(Boolean),
    };

    let error;
    if (isNew) {
      ({ error } = await supabase.from("products").insert(payload));
    } else {
      ({ error } = await supabase.from("products").update(payload).eq("id", id!));
    }

    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: isNew ? "Product created!" : "Product updated!" });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      navigate("/admin/products");
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl">
        <Button variant="ghost" onClick={() => navigate("/admin/products")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />{isNew ? "Back to Products" : "Back"}
        </Button>

        <h1 className="text-2xl mb-6">{isNew ? "New Product" : `Edit: ${form.name}`}</h1>

        <div className="space-y-6">
          {/* Name + Auto-Slug */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => handleNameChange(e.target.value)} required aria-label="Product name" />
            </div>
            <div className="space-y-2">
              <Label>Slug <span className="text-muted-foreground text-xs">(auto-generated)</span></Label>
              <Input value={form.slug} readOnly className="bg-muted/30 cursor-default" tabIndex={-1} aria-label="Product slug" />
            </div>
          </div>

          {/* Brand + Category + League dropdowns */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Brand</Label>
              <Select value={form.brand} onValueChange={(v) => setForm({ ...form, brand: v === "__none__" ? "" : v })}>
                <SelectTrigger aria-label="Select brand"><SelectValue placeholder="Select brand" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No brand</SelectItem>
                  {brands.map((b) => <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger aria-label="Select category"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>League</Label>
              <Select value={form.league} onValueChange={(v) => setForm({ ...form, league: v === "__none__" ? "" : v })}>
                <SelectTrigger aria-label="Select league"><SelectValue placeholder="Select league" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No league</SelectItem>
                  {leagues.map((l, i) => <SelectItem key={`${l.name}-${i}`} value={l.name}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Price + Discounted Price + Stock */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2"><Label>Price (BDT)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required aria-label="Price" /></div>
            <div className="space-y-2"><Label>Discounted Price (BDT)</Label><Input type="number" value={form.compare_price} onChange={(e) => setForm({ ...form, compare_price: e.target.value })} aria-label="Discounted price" /></div>
            <div className="space-y-2"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required aria-label="Stock" /></div>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={5} aria-label="Description" />
          </div>

          {/* Sizes */}
          <div className="space-y-2">
            <Label>Sizes</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {sizes.map((s, i) => (
                <span key={i} className="flex items-center gap-1 border border-border px-3 py-1 text-sm">
                  {s}
                  <button onClick={() => removeSize(i)} className="text-muted-foreground hover:text-destructive" aria-label={`Remove size ${s}`}><Trash2 className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input value={sizeInput} onChange={(e) => setSizeInput(e.target.value)} placeholder="e.g. XL" className="max-w-[120px]"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSize(); }}} aria-label="Size input" />
              <Button type="button" variant="outline" size="sm" onClick={addSize}><Plus className="h-3 w-3 mr-1" />Add</Button>
            </div>
          </div>

          {/* Images */}
          <div className="space-y-3">
            <Label>Product Images</Label>
            <MultiImageUpload
              value={form.images}
              onChange={(imgs) => setForm({ ...form, images: imgs })}
              folder="products"
            />
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} id="active-toggle" />
            <Label htmlFor="active-toggle">Active</Label>
          </div>

          <div className="flex gap-3 pt-4 border-t border-border">
            <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
              {saving ? "Saving..." : isNew ? "Create Product" : "Save Changes"}
            </Button>
            <Button variant="outline" onClick={() => navigate("/admin/products")}>Cancel</Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default ProductEdit;
