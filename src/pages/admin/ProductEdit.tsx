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
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MultiImageUpload from "@/components/admin/MultiImageUpload";
import ImageUpload from "@/components/admin/ImageUpload";
import { useCategories } from "@/hooks/useProducts";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

const slugify = (text: string) =>
  text.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-");

interface VariantRow {
  id?: string;
  name: string;
  sku: string;
  price: string;
  stock: string;
  image_url: string;
}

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

  const { data: leagues = [] } = useQuery({
    queryKey: ["admin-leagues"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("leagues").select("*").order("sort_order");
      if (error) throw error;
      return data as { id: string; name: string }[];
    },
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["admin-teams"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("teams").select("*").order("name");
      if (error) throw error;
      return data as { id: string; name: string; logo_url: string | null }[];
    },
  });

  const { data: countries = [] } = useQuery({
    queryKey: ["admin-countries"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("countries").select("*").order("name");
      if (error) throw error;
      return data as { id: string; name: string; flag_url: string | null }[];
    },
  });

  const isNew = id === "new";

  const [form, setForm] = useState({
    name: "", slug: "", brand: "", price: "", compare_price: "", stock: "",
    category_id: "", league: "", team_id: "", description: "", is_active: true, images: [] as string[],
  });
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: product } = useQuery({
    queryKey: ["admin-product", id],
    enabled: !isNew && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, variants:product_variants(*)").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: productCountries = [] } = useQuery({
    queryKey: ["admin-product-countries", id],
    enabled: !isNew && !!id,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("product_countries").select("country_id").eq("product_id", id!);
      if (error) throw error;
      return (data ?? []).map((pc: any) => pc.country_id as string);
    },
  });

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name, slug: product.slug, brand: product.brand ?? "",
        price: String(product.price), compare_price: String(product.compare_price ?? ""),
        stock: String(product.stock), category_id: product.category_id ?? "",
        league: product.league ?? "",
        team_id: (product as any).team_id ?? "",
        description: product.description ?? "", is_active: product.is_active,
        images: Array.isArray(product.images) ? (product.images as string[]) : [],
      });
      const existingVariants = (product as any).variants ?? [];
      setVariants(existingVariants.map((v: any) => ({
        id: v.id,
        name: v.name,
        sku: v.sku ?? "",
        price: v.price ? String(v.price) : "",
        stock: String(v.stock ?? 0),
        image_url: v.image_url ?? "",
      })));
    }
  }, [product]);

  useEffect(() => {
    if (productCountries.length > 0) {
      setSelectedCountries(productCountries);
    }
  }, [productCountries]);

  const handleNameChange = (name: string) => {
    setForm(prev => ({ ...prev, name, slug: slugify(name) }));
  };

  const addVariant = () => setVariants([...variants, { name: "", sku: "", price: "", stock: "0", image_url: "" }]);
  const removeVariant = (i: number) => setVariants(variants.filter((_, idx) => idx !== i));
  const updateVariant = (i: number, field: keyof VariantRow, value: string) => {
    setVariants(prev => prev.map((v, idx) => idx === i ? { ...v, [field]: value } : v));
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      name: form.name, slug: form.slug || slugify(form.name), brand: form.brand || null,
      price: Number(form.price), compare_price: form.compare_price ? Number(form.compare_price) : null,
      stock: Number(form.stock), category_id: form.category_id || null,
      league: form.league || null,
      team_id: form.team_id || null,
      description: form.description || null, is_active: form.is_active,
      images: form.images.filter(Boolean),
    };

    let error;
    let productId = id;

    if (isNew) {
      const { data, error: insertErr } = await (supabase as any).from("products").insert(payload).select("id").single();
      error = insertErr;
      if (data) productId = data.id;
    } else {
      ({ error } = await (supabase as any).from("products").update(payload).eq("id", id!));
    }

    if (error) {
      setSaving(false);
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    // Save variants
    if (productId && productId !== "new") {
      await (supabase as any).from("product_variants").delete().eq("product_id", productId);
      const validVariants = variants.filter(v => v.name.trim());
      if (validVariants.length > 0) {
        const { error: varErr } = await (supabase as any).from("product_variants").insert(
          validVariants.map(v => ({
            product_id: productId!,
            name: v.name.trim(),
            sku: v.sku.trim() || null,
            price: v.price ? Number(v.price) : null,
            stock: Number(v.stock) || 0,
            image_url: v.image_url || null,
          }))
        );
        if (varErr) {
          toast({ title: "Product saved, but variant error", description: varErr.message, variant: "destructive" });
        }
      }

      // Save country assignments
      await (supabase as any).from("product_countries").delete().eq("product_id", productId);
      if (selectedCountries.length > 0) {
        await (supabase as any).from("product_countries").insert(
          selectedCountries.map(cid => ({ product_id: productId!, country_id: cid }))
        );
      }
    }

    setSaving(false);
    toast({ title: isNew ? "Product created!" : "Product updated!" });
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["admin-product", id] });
    navigate("/rtj-admin/products");
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl">
        <Button variant="ghost" onClick={() => navigate("/rtj-admin/products")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />{isNew ? "Back to Products" : "Back"}
        </Button>

        <h1 className="text-2xl mb-6">{isNew ? "New Product" : `Edit: ${form.name}`}</h1>

        <div className="space-y-6">
          {/* Name + Auto-Slug */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => handleNameChange(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Slug <span className="text-muted-foreground text-xs">(auto-generated)</span></Label>
              <Input value={`products/${form.slug}`} readOnly className="bg-muted/30" />
            </div>
          </div>

          {/* League + Brand + Category */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>League</Label>
              <Select value={form.league || "__none__"} onValueChange={(v) => setForm({ ...form, league: v === "__none__" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select league" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No league</SelectItem>
                  {leagues.map((l) => <SelectItem key={l.id} value={l.name}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Brand</Label>
              <Select value={form.brand} onValueChange={(v) => setForm({ ...form, brand: v === "__none__" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No brand</SelectItem>
                  {brands.map((b) => <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          {/* Team */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Team</Label>
              <Select value={form.team_id || "__none__"} onValueChange={(v) => setForm({ ...form, team_id: v === "__none__" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select team" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No team</SelectItem>
                  {teams.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Price + Discounted Price + Stock */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2"><Label>Price (BDT)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
            <div className="space-y-2"><Label>Discounted Price (BDT)</Label><Input type="number" value={form.compare_price} onChange={(e) => setForm({ ...form, compare_price: e.target.value })} /></div>
            <div className="space-y-2"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required /></div>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={8} className="font-mono text-sm resize-y" />
          </div>

          {/* Countries */}
          <div className="space-y-2">
            <Label>Countries</Label>
            <div className="border border-border p-3 max-h-40 overflow-y-auto space-y-2">
              {countries.map((c) => (
                <label key={c.id} className="flex items-center gap-2 cursor-pointer text-sm">
                  <Checkbox
                    checked={selectedCountries.includes(c.id)}
                    onCheckedChange={(checked) => {
                      setSelectedCountries(prev =>
                        checked ? [...prev, c.id] : prev.filter(cid => cid !== c.id)
                      );
                    }}
                  />
                  <span className="font-normal">{c.name}</span>
                </label>
              ))}
              {countries.length === 0 && <p className="text-xs text-muted-foreground">No countries added yet. Go to Countries in the admin menu to add some.</p>}
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Variants (Size, Color, etc.)</Label>
              <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                <Plus className="h-3 w-3 mr-1" />Add Variant
              </Button>
            </div>
            {variants.length === 0 && (
              <p className="text-sm text-muted-foreground">No variants added. Click "Add Variant" to add sizes, colors, etc.</p>
            )}
            {variants.map((v, i) => (
              <div key={i} className="border border-border p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Variant {i + 1}</span>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeVariant(i)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Name</Label>
                    <Input value={v.name} onChange={(e) => updateVariant(i, "name", e.target.value)} placeholder="e.g. XL" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">SKU</Label>
                    <Input value={v.sku} onChange={(e) => updateVariant(i, "sku", e.target.value)} placeholder="Optional" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Price (override)</Label>
                    <Input type="number" value={v.price} onChange={(e) => updateVariant(i, "price", e.target.value)} placeholder="Same as product" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Stock</Label>
                    <Input type="number" value={v.stock} onChange={(e) => updateVariant(i, "stock", e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Variant Image</Label>
                  <ImageUpload value={v.image_url} onChange={(url) => updateVariant(i, "image_url", url)} folder="products/variants" />
                </div>
              </div>
            ))}
          </div>

          {/* Images */}
          <div className="space-y-3">
            <Label>Product Images</Label>
            <MultiImageUpload value={form.images} onChange={(imgs) => setForm({ ...form, images: imgs })} folder="products" suggestedAspect="portrait" />
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} id="active-toggle" />
            <Label htmlFor="active-toggle">Active</Label>
          </div>

          <div className="flex gap-3 pt-4 border-t border-border">
            <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
              {saving ? "Saving..." : isNew ? "Create Product" : "Save Changes"}
            </Button>
            <Button variant="outline" onClick={() => navigate("/rtj-admin/products")}>Cancel</Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default ProductEdit;
