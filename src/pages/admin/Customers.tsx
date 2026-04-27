import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { Eye, Pencil, ShieldCheck, ShieldOff, Ban, Clock, Search, Mail, Phone, MapPin, ShoppingBag, Heart, List } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PAGE_SIZE = 20;

const AdminCustomers = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const [viewing, setViewing] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ full_name: "", phone: "" });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  // Action dialog
  const [actionDialog, setActionDialog] = useState<{ type: string; target: any } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [suspendEnd, setSuspendEnd] = useState("");

  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Customer detail data
  const { data: customerDetail } = useQuery({
    queryKey: ["admin-customer-detail", viewing?.user_id],
    enabled: !!viewing,
    queryFn: async () => {
      const uid = viewing.user_id;
      const [addresses, wishlist, cart, orders, roles, actions] = await Promise.all([
        supabase.from("addresses").select("*").eq("user_id", uid),
        supabase.from("wishlists").select("*, product:products(name, images)").eq("user_id", uid),
        supabase.from("cart_items").select("*, product:products(name, price, images)").eq("user_id", uid),
        supabase.from("orders").select("*, items:order_items(*, product:products(name))").eq("user_id", uid).order("created_at", { ascending: false }),
        supabase.from("user_roles").select("*").eq("user_id", uid),
        (supabase as any).from("customer_actions").select("*").eq("target_user_id", uid).order("created_at", { ascending: false }),
      ]);
      return {
        addresses: addresses.data ?? [],
        wishlist: wishlist.data ?? [],
        cart: cart.data ?? [],
        orders: orders.data ?? [],
        roles: roles.data ?? [],
        actions: actions.data ?? [],
      };
    },
  });

  const filtered = profiles.filter((p: any) =>
    !search || (p.full_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (p.phone ?? "").includes(search)
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const openEdit = (p: any) => { setEditing(p); setForm({ full_name: p.full_name ?? "", phone: p.phone ?? "" }); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({ full_name: form.full_name || null, phone: form.phone || null }).eq("id", editing.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    setEditing(null);
    qc.invalidateQueries({ queryKey: ["admin-customers"] });
  };

  const performAction = async () => {
    if (!actionDialog || !user) return;
    const { type, target } = actionDialog;

    if (type === "promote") {
      await supabase.from("user_roles").insert({ user_id: target.user_id, role: "admin" as any });
    } else if (type === "demote") {
      await supabase.from("user_roles").delete().eq("user_id", target.user_id).eq("role", "admin" as any);
    } else if (type === "block") {
      await supabase.from("profiles").update({ status: "blocked" } as any).eq("id", target.id);
    } else if (type === "suspend") {
      await supabase.from("profiles").update({ status: "suspended" } as any).eq("id", target.id);
    }

    // Log the action
    await (supabase as any).from("customer_actions").insert({
      target_user_id: target.user_id,
      action: type,
      reason: actionReason,
      start_date: new Date().toISOString(),
      end_date: type === "suspend" && suspendEnd ? new Date(suspendEnd).toISOString() : null,
      performed_by: user.id,
    });

    toast({ title: `Customer ${type}d successfully` });
    setActionDialog(null);
    setActionReason("");
    setSuspendEnd("");
    qc.invalidateQueries({ queryKey: ["admin-customers"] });
    qc.invalidateQueries({ queryKey: ["admin-customer-detail"] });
  };

  const isAdmin = (uid: string) => customerDetail?.roles?.some((r: any) => r.role === "admin" && r.user_id === uid);

  const statusBadge = (status: string) => {
    const cls = status === "blocked" ? "bg-destructive/10 text-destructive" :
                status === "suspended" ? "bg-yellow-500/10 text-yellow-700" :
                "bg-green-500/10 text-green-700";
    return <span className={`text-xs px-2 py-0.5 ${cls}`}>{status ?? "active"}</span>;
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Customers</h1>
      <p className="text-sm text-muted-foreground mb-6 font-normal">Manage customer accounts and profiles</p>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or phone..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="pl-9" aria-label="Search customers" />
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} customers</span>
      </div>

      {/* Mobile card view */}
      <div className="sm:hidden space-y-3">
        {paginated.map((p: any) => (
          <div key={p.id} className="border border-border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar className="h-8 w-8 shrink-0">
                  {p.avatar_url ? <AvatarImage src={p.avatar_url} alt={p.full_name ?? "User"} /> : null}
                  <AvatarFallback className="text-xs">{(p.full_name ?? "U")[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="font-medium text-sm truncate">{p.full_name || "—"}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => setViewing(p)} className="p-1 hover:bg-secondary rounded-sm"><Eye className="h-4 w-4" /></button>
                <button onClick={() => openEdit(p)} className="p-1 hover:bg-secondary rounded-sm"><Pencil className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{p.phone || "No phone"}</span>
              <div className="flex items-center gap-2">
                {statusBadge(p.status ?? "active")}
                <span>{format(new Date(p.created_at), "PP")}</span>
              </div>
            </div>
          </div>
        ))}
        {paginated.length === 0 && <p className="text-center text-muted-foreground py-6">No customers found</p>}
      </div>

      {/* Desktop table view */}
      <div className="border border-border hidden sm:block">
        <table className="w-full text-sm" aria-label="Customers table">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Customer</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Phone</th>
               <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Status</th>
               <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Joined</th>
               <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((p: any) => (
              <tr key={p.id} className="border-b border-border last:border-0 transition-colors hover:bg-secondary/30">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      {p.avatar_url ? <AvatarImage src={p.avatar_url} alt={p.full_name ?? "User"} /> : null}
                      <AvatarFallback className="text-xs">{(p.full_name ?? "U")[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <span className="font-medium">{p.full_name || "—"}</span>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-muted-foreground">{p.phone || "—"}</td>
                <td className="p-3">{statusBadge(p.status ?? "active")}</td>
                <td className="p-3 text-right text-muted-foreground">{format(new Date(p.created_at), "PP")}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setViewing(p)} aria-label={`View ${p.full_name ?? "customer"}`} className="p-1 hover:bg-secondary rounded-sm transition-colors"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => openEdit(p)} aria-label={`Edit ${p.full_name ?? "customer"}`} className="p-1 hover:bg-secondary rounded-sm transition-colors"><Pencil className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No customers found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-muted-foreground">Page {page + 1} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {/* Customer Detail View */}
      <Dialog open={!!viewing} onOpenChange={(v) => !v && setViewing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Customer Profile</DialogTitle></DialogHeader>
          {viewing && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  {viewing.avatar_url ? <AvatarImage src={viewing.avatar_url} alt={viewing.full_name ?? "User"} /> : null}
                  <AvatarFallback className="text-lg">{(viewing.full_name ?? "U")[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="space-y-0.5">
                  <h3 className="font-medium text-lg">{viewing.full_name || "—"}</h3>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Phone className="h-3 w-3" />{viewing.phone || "No phone"}
                  </div>
                  <p className="text-xs text-muted-foreground">Joined {format(new Date(viewing.created_at), "PPP")}</p>
                  {viewing.last_active_at && <p className="text-xs text-muted-foreground">Last active {format(new Date(viewing.last_active_at), "PPp")}</p>}
                  <div className="pt-1">{statusBadge(viewing.status ?? "active")}
                    {isAdmin(viewing.user_id) && <Badge className="ml-2 text-xs" variant="secondary">Admin</Badge>}
                  </div>
                </div>
              </div>

              {/* Admin Actions */}
              <div className="flex flex-wrap gap-2">
                {!isAdmin(viewing.user_id) && (
                  <Button size="sm" variant="outline" onClick={() => setActionDialog({ type: "promote", target: viewing })} aria-label="Promote to admin">
                    <ShieldCheck className="h-3 w-3 mr-1" />Promote
                  </Button>
                )}
                {isAdmin(viewing.user_id) && (
                  <Button size="sm" variant="outline" onClick={() => setActionDialog({ type: "demote", target: viewing })} aria-label="Demote from admin">
                    <ShieldOff className="h-3 w-3 mr-1" />Demote
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setActionDialog({ type: "block", target: viewing })} aria-label="Block customer">
                  <Ban className="h-3 w-3 mr-1" />Block
                </Button>
                <Button size="sm" variant="outline" onClick={() => setActionDialog({ type: "suspend", target: viewing })} aria-label="Suspend customer">
                  <Clock className="h-3 w-3 mr-1" />Suspend
                </Button>
                {(viewing.status === "blocked" || viewing.status === "suspended") && (
                  <Button size="sm" variant="outline" onClick={async () => {
                    await supabase.from("profiles").update({ status: "active" } as any).eq("id", viewing.id);
                    await (supabase as any).from("customer_actions").insert({
                      target_user_id: viewing.user_id, action: "reactivate",
                      reason: "Admin reactivated", start_date: new Date().toISOString(),
                      performed_by: user?.id,
                    });
                    toast({ title: "Customer reactivated" });
                    qc.invalidateQueries({ queryKey: ["admin-customers"] });
                    qc.invalidateQueries({ queryKey: ["admin-customer-detail"] });
                    setViewing({ ...viewing, status: "active" });
                  }}>Reactivate</Button>
                )}
              </div>

              <Tabs defaultValue="orders" className="w-full">
                <TabsList className="w-full grid grid-cols-3 sm:grid-cols-5">
                  <TabsTrigger value="orders" className="text-xs"><ShoppingBag className="h-3 w-3 mr-1 hidden sm:inline" />Orders</TabsTrigger>
                  <TabsTrigger value="addresses" className="text-xs"><MapPin className="h-3 w-3 mr-1 hidden sm:inline" />Addr.</TabsTrigger>
                  <TabsTrigger value="wishlist" className="text-xs"><Heart className="h-3 w-3 mr-1 hidden sm:inline" />Wish</TabsTrigger>
                  <TabsTrigger value="cart" className="text-xs"><ShoppingBag className="h-3 w-3 mr-1 hidden sm:inline" />Cart</TabsTrigger>
                  <TabsTrigger value="log" className="text-xs"><List className="h-3 w-3 mr-1 hidden sm:inline" />Log</TabsTrigger>
                </TabsList>

                <TabsContent value="orders" className="space-y-2 mt-4">
                  {(customerDetail?.orders ?? []).map((o: any) => (
                    <div key={o.id} className="border border-border p-3 text-sm transition-colors hover:bg-secondary/20">
                      <div className="flex justify-between">
                        <span className="font-mono text-xs">{o.id.slice(0, 8)}</span>
                        <Badge variant="secondary" className="text-xs capitalize">{o.status}</Badge>
                      </div>
                      <div className="flex justify-between mt-1 text-muted-foreground">
                        <span>৳{Number(o.total).toLocaleString()}</span>
                        <span>{format(new Date(o.created_at), "PP")}</span>
                      </div>
                      {o.items?.map((item: any) => (
                        <p key={item.id} className="text-xs text-muted-foreground mt-1">{item.product?.name} × {item.quantity}</p>
                      ))}
                    </div>
                  ))}
                  {(customerDetail?.orders ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No orders</p>}
                </TabsContent>

                <TabsContent value="addresses" className="space-y-2 mt-4">
                  {(customerDetail?.addresses ?? []).map((a: any) => (
                    <div key={a.id} className="border border-border p-3 text-sm">
                      <p className="font-medium">{a.label} {a.is_default && <Badge variant="secondary" className="ml-2 text-xs">Default</Badge>}</p>
                      <p className="text-muted-foreground">{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
                      <p className="text-muted-foreground">{a.city}, {a.country} {a.postal_code ?? ""}</p>
                    </div>
                  ))}
                  {(customerDetail?.addresses ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No addresses</p>}
                </TabsContent>

                <TabsContent value="wishlist" className="space-y-2 mt-4">
                  {(customerDetail?.wishlist ?? []).map((w: any) => (
                    <div key={w.id} className="border border-border p-3 text-sm flex items-center gap-3">
                      <img src={(w.product?.images as any)?.[0] ?? "/placeholder.svg"} alt="" className="h-10 w-10 object-contain" loading="lazy" />
                      <span>{w.product?.name ?? "Unknown"}</span>
                    </div>
                  ))}
                  {(customerDetail?.wishlist ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No wishlist items</p>}
                </TabsContent>

                <TabsContent value="cart" className="space-y-2 mt-4">
                  {(customerDetail?.cart ?? []).map((c: any) => (
                    <div key={c.id} className="border border-border p-3 text-sm flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={(c.product?.images as any)?.[0] ?? "/placeholder.svg"} alt="" className="h-10 w-10 object-contain" loading="lazy" />
                        <div>
                          <span>{c.product?.name ?? "Unknown"}</span>
                          <p className="text-xs text-muted-foreground">৳{Number(c.product?.price ?? 0).toLocaleString()}</p>
                        </div>
                      </div>
                      <span className="text-muted-foreground">× {c.quantity}</span>
                    </div>
                  ))}
                  {(customerDetail?.cart ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Cart is empty</p>}
                </TabsContent>

                <TabsContent value="log" className="space-y-2 mt-4">
                  {(customerDetail?.actions ?? []).map((a: any) => (
                    <div key={a.id} className="border border-border p-3 text-sm">
                      <div className="flex justify-between">
                        <span className="capitalize font-medium">{a.action}</span>
                        <span className="text-muted-foreground text-xs">{format(new Date(a.created_at), "PPp")}</span>
                      </div>
                      {a.reason && <p className="text-xs text-muted-foreground mt-1">Reason: {a.reason}</p>}
                      {a.end_date && <p className="text-xs text-muted-foreground">Until: {format(new Date(a.end_date), "PP")}</p>}
                    </div>
                  ))}
                  {(customerDetail?.actions ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No activity logged</p>}
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Customer</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2"><Label>Full Name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <Button type="submit" className="w-full">Update</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Action Dialog */}
      <Dialog open={!!actionDialog} onOpenChange={(v) => !v && setActionDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle className="capitalize">{actionDialog?.type} Customer</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea value={actionReason} onChange={(e) => setActionReason(e.target.value)} placeholder="Reason for this action..." rows={3} />
            </div>
            {actionDialog?.type === "suspend" && (
              <div className="space-y-2">
                <Label>Suspend Until</Label>
                <Input type="date" value={suspendEnd} onChange={(e) => setSuspendEnd(e.target.value)} />
              </div>
            )}
            <Button onClick={performAction} className="w-full capitalize">{actionDialog?.type} Customer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminCustomers;
