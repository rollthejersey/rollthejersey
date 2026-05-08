import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCategories } from "@/hooks/useProducts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import MultiImageUpload from "@/components/admin/MultiImageUpload";

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

interface Variant {
  name: string;
  sku: string;
  price: string;
  stock: string;
  options: Record<string, string>;
  image_url: string;
}

const emptyVariant = (): Variant => ({ name: "", sku: "", price: "", stock: "0", options: {}, image_url: "" });

const AdminProducts = () => {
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
      return data as { id: string; name: string }[];
    },
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, category:categories(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    name: "", slug: "", brand: "", league: "", team_id: "", price: "", compare_price: "", stock: "",
    category_id: "", description: "", images: [] as string[], is_active: true,
  });
  const [variants, setVariants] = useState<Variant[]>([]);

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", slug: "", brand: "", league: "", team_id: "", price: "", compare_price: "", stock: "", category_id: "", description: "", images: [], is_active: true });
    setVariants([]);
    setOpen(true);
  };

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({
      name: p.name, slug: p.slug, brand: p.brand ?? "", league: (p as any).league ?? "",
      team_id: (p as any).team_id ?? "",
      price: String(p.price), compare_price: String(p.compare_price ?? ""),
      stock: String(p.stock), category_id: p.category_id ?? "", description: p.description ?? "",
      images: Array.isArray(p.images) ? (p.images as string[]) : [], is_active: p.is_active,
    });
    setVariants([]);
    setOpen(true);
  };

  const addVariant = () => setVariants([...variants, emptyVariant()]);
  const removeVariant = (i: number) => setVariants(variants.filter((_, idx) => idx !== i));
  const updateVariant = (i: number, field: keyof Variant, value: string) => {
    setVariants(variants.map((v, idx) => idx === i ? { ...v, [field]: value } : v));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name, slug: form.slug || slugify(form.name), brand: form.brand || null,
      league: form.league || null, team_id: form.team_id || null,
      price: Number(form.price),
      compare_price: form.compare_price ? Number(form.compare_price) : null,
      stock: Number(form.stock), category_id: form.category_id || null, description: form.description || null,
      images: form.images.filter(Boolean),
      is_active: form.is_active,
    };

    let productId: string | null = null;

    if (editing) {
      const { error } = await supabase.from("products").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      productId = editing.id;
    } else {
      const { data, error } = await supabase.from("products").insert(payload).select("id").single();
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      productId = data.id;
    }

    // Save variants
    if (productId && variants.length > 0) {
      const variantPayloads = variants
        .filter((v) => v.name.trim())
        .map((v) => ({
          product_id: productId!,
          name: v.name,
          sku: v.sku || null,
          price: v.price ? Number(v.price) : null,
          stock: Number(v.stock) || 0,
          options: v.options,
          image_url: v.image_url || null,
        }));
      if (variantPayloads.length > 0) {
        const { error } = await supabase.from("product_variants").insert(variantPayloads);
        if (error) { toast({ title: "Variant error", description: error.message, variant: "destructive" }); }
      }
    }

    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("products").update({ is_active: !current }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const prevStockRef = useRef<Record<string, number>>({});

  const toggleStock = async (id: string, currentStock: number) => {
    if (currentStock > 0) {
      // Going out of stock — remember the current stock value
      prevStockRef.current[id] = currentStock;
      await supabase.from("products").update({ stock: 0 }).eq("id", id);
    } else {
      // Restoring — use the remembered value, fallback to 1
      const restored = prevStockRef.current[id] ?? 1;
      await supabase.from("products").update({ stock: restored }).eq("id", id);
    }
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const handleDelete = async (id: string) => {
    await supabase.from("products").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Products</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button onClick={openNew} size="sm"><Plus className="h-4 w-4 mr-1" /> Add</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? "Edit Product" : "New Product"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} required />
                </div>
                <div className="space-y-2"><Label>Slug</Label><Input value={`products/${form.slug}`} readOnly className="bg-muted" /></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>League</Label>
                  <Select value={form.league} onValueChange={(v) => setForm({ ...form, league: v === "__none__" ? "" : v })}>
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2"><Label>Price (BDT)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
                <div className="space-y-2"><Label>Discounted Price</Label><Input type="number" value={form.compare_price} onChange={(e) => setForm({ ...form, compare_price: e.target.value })} /></div>
                <div className="space-y-2"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required /></div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={6}
                  className="font-mono text-sm leading-relaxed resize-y"
                  placeholder="Write product description here..."
                />
              </div>

              {/* Variants */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base">Variants</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                    <Plus className="h-3 w-3 mr-1" /> Add Variant
                  </Button>
                </div>
                {variants.length === 0 && (
                  <p className="text-sm text-muted-foreground">No variants added. Click "Add Variant" to add sizes, colors, etc.</p>
                )}
                {variants.map((v, i) => (
                  <div key={i} className="border border-border rounded-md p-3 space-y-3">
                    <div className="flex items-center justify-between">
                       <span className="text-sm font-medium">Variant {i + 1}</span>
                      <button type="button" onClick={() => removeVariant(i)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Name (e.g. XL, Red)</Label>
                        <Input value={v.name} onChange={(e) => updateVariant(i, "name", e.target.value)} placeholder="e.g. XL" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">SKU</Label>
                        <Input value={v.sku} onChange={(e) => updateVariant(i, "sku", e.target.value)} placeholder="Optional" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Price (override)</Label>
                        <Input type="number" value={v.price} onChange={(e) => updateVariant(i, "price", e.target.value)} placeholder="Same as product" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Stock</Label>
                        <Input type="number" value={v.stock} onChange={(e) => updateVariant(i, "stock", e.target.value)} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <Label>Product Images</Label>
                <MultiImageUpload value={form.images} onChange={(imgs) => setForm({ ...form, images: imgs })} folder="products" suggestedAspect="portrait" />
              </div>

              <div className="flex items-center gap-3">
                <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
                <Label>Active</Label>
              </div>
              <Button type="submit" className="w-full">{editing ? "Update" : "Create"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Mobile card view */}
      <div className="sm:hidden space-y-3">
        {products.map((p: any) => (
          <div key={p.id} className="border border-border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm truncate mr-2">{p.name}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => navigate(`/rtj-admin/products/${p.id}`)}><Pencil className="h-4 w-4" /></button>
                <button onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{p.category?.name ?? "No category"}</span>
              <span>৳{Number(p.price).toLocaleString()} · Stock: {p.stock}</span>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5"><Switch checked={p.stock > 0} onCheckedChange={() => toggleStock(p.id, p.stock)} className="scale-75" /><span>In Stock</span></label>
              <label className="flex items-center gap-1.5"><Switch checked={p.is_active} onCheckedChange={() => toggleActive(p.id, p.is_active)} className="scale-75" /><span>Active</span></label>
            </div>
          </div>
        ))}
        {products.length === 0 && <p className="text-center text-muted-foreground py-6">No products yet</p>}
      </div>

      {/* Desktop table view */}
      <div className="border border-border hidden sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Product</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Category</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Price</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Stock</th>
              <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide">In Stock</th>
              <th className="text-center p-3 font-medium font-sans text-sm uppercase tracking-wide">Active</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p: any) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="p-3">{p.name}</td>
                <td className="p-3 text-muted-foreground">{p.category?.name ?? "—"}</td>
                <td className="p-3 text-right">৳{Number(p.price).toLocaleString()}</td>
                <td className="p-3 text-right">{p.stock}</td>
                <td className="p-3 text-center">
                  <Switch checked={p.stock > 0} onCheckedChange={() => toggleStock(p.id, p.stock)} />
                </td>
                <td className="p-3 text-center">
                  <Switch checked={p.is_active} onCheckedChange={() => toggleActive(p.id, p.is_active)} />
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => navigate(`/rtj-admin/products/${p.id}`)}><Pencil className="h-4 w-4 inline" /></button>
                  <button onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4 inline text-destructive" /></button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No products yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default AdminProducts;
