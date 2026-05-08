import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, GripVertical, Save, ArrowUp, ArrowDown } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { navIconMap, navIconNames } from "@/lib/navIcons";

const AdminNavigation = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [links, setLinks] = useState<{ label: string; url: string }[]>([]);
  const [buttons, setButtons] = useState<{ id: string; icon: string; label: string; url: string }[]>([]);
  const [headerTitle, setHeaderTitle] = useState("");
  const [headerSubtitle, setHeaderSubtitle] = useState("");
  const [builtinUrls, setBuiltinUrls] = useState<Record<string, string>>({
    support: "/pages/support",
    wishlist: "/account/wishlist",
    account: "/account/profile",
    cart: "/cart",
  });
  const [builtinEnabled, setBuiltinEnabled] = useState<Record<string, boolean>>({
    search: true, support: true, account: true, cart: true, wishlist: true,
  });
  const builtinKeys = ["search", "support", "account", "cart", "wishlist"];
  // Unified order ids: "b:<key>" for built-ins, "c:<id>" for custom buttons.
  const [combinedOrder, setCombinedOrder] = useState<string[]>(builtinKeys.map((k) => `b:${k}`));

  const { data: config } = useQuery({
    queryKey: ["site-config", "nav_links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_links").single();
      return data?.value ?? [];
    },
  });

  const { data: headerConfig } = useQuery({
    queryKey: ["site-config", "nav_header"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_header").single();
      return data?.value ?? {};
    },
  });

  const { data: buttonsConfig } = useQuery({
    queryKey: ["site-config", "nav_buttons"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_buttons").single();
      return data?.value ?? null;
    },
  });

  const { data: builtinConfig } = useQuery({
    queryKey: ["site-config", "nav_builtin"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("site_config").select("value").eq("key", "nav_builtin").single();
      return data?.value ?? null;
    },
  });

  const { data: linkSources } = useQuery({
    queryKey: ["nav-link-sources"],
    queryFn: async () => {
      const [cats, leagues, pages] = await Promise.all([
        supabase.from("categories").select("name, slug").order("name"),
        supabase.from("leagues").select("name, slug").eq("is_active", true).order("name"),
        supabase.from("static_pages").select("title, slug").eq("is_published", true).order("title"),
      ]);
      return {
        categories: (cats.data ?? []).map((c: any) => ({ label: c.name, url: `/category/${c.slug}` })),
        leagues: (leagues.data ?? []).map((l: any) => ({ label: l.name, url: `/league/${l.slug}` })),
        pages: (pages.data ?? []).map((p: any) => ({ label: p.title, url: `/pages/${p.slug}` })),
        builtin: [
          { label: "Home", url: "/" },
          { label: "Shop", url: "/shop" },
          { label: "Cart", url: "/cart" },
          { label: "Checkout", url: "/checkout" },
          { label: "Account", url: "/account/profile" },
          { label: "Wishlist", url: "/account/wishlist" },
          { label: "Orders", url: "/account/orders" },
        ],
      };
    },
  });

  useEffect(() => {
    if (config) setLinks(config);
  }, [config]);

  useEffect(() => {
    if (buttonsConfig && Array.isArray(buttonsConfig)) {
      setButtons(
        buttonsConfig.map((b: any) => ({
          id: b.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
          icon: b.icon ?? "Star",
          label: b.label ?? "",
          url: b.url ?? "",
        }))
      );
    }
  }, [buttonsConfig]);

  useEffect(() => {
    if (builtinConfig && typeof builtinConfig === "object") {
      if (builtinConfig.urls) setBuiltinUrls((u) => ({ ...u, ...builtinConfig.urls }));
      if (builtinConfig.enabled) setBuiltinEnabled((e) => ({ ...e, ...builtinConfig.enabled }));
      if (Array.isArray(builtinConfig.order) && builtinConfig.order.length) {
        // Migrate legacy entries (bare keys → "b:<key>")
        const normalized = builtinConfig.order.map((s: string) =>
          s.includes(":") ? s : builtinKeys.includes(s) ? `b:${s}` : s
        );
        setCombinedOrder(normalized);
      }
    }
  }, [builtinConfig]);

  // Reconcile combinedOrder whenever builtins or custom button ids change:
  // append new ids, drop stale ones.
  useEffect(() => {
    const validIds = new Set<string>([
      ...builtinKeys.map((k) => `b:${k}`),
      ...buttons.map((b) => `c:${b.id}`),
    ]);
    setCombinedOrder((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      const missing = [...validIds].filter((id) => !filtered.includes(id));
      const next = [...filtered, ...missing];
      // Avoid render loops if unchanged
      if (next.length === prev.length && next.every((v, i) => v === prev[i])) return prev;
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buttons]);

  useEffect(() => {
    if (headerConfig) {
      setHeaderTitle(headerConfig.title || "");
      setHeaderSubtitle(headerConfig.subtitle || "");
    }
  }, [headerConfig]);

  const addLink = () => setLinks([...links, { label: "", url: "" }]);
  const handleSelectSource = (i: number, val: string) => {
    if (!val) return;
    const [label, url] = val.split("|||");
    const updated = [...links];
    updated[i] = { label, url };
    setLinks(updated);
  };
  const removeLink = (i: number) => setLinks(links.filter((_, idx) => idx !== i));
  const updateLink = (i: number, field: string, val: string) => {
    const updated = [...links];
    (updated[i] as any)[field] = val;
    setLinks(updated);
  };
  const moveLink = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= links.length) return;
    const updated = [...links];
    [updated[i], updated[j]] = [updated[j], updated[i]];
    setLinks(updated);
  };
  const setLinkPriority = (i: number, val: string) => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return;
    const target = Math.max(1, Math.min(links.length, n)) - 1;
    if (target === i) return;
    const updated = [...links];
    const [moved] = updated.splice(i, 1);
    updated.splice(target, 0, moved);
    setLinks(updated);
  };

  const newId = () =>
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const addButton = () => {
    const id = newId();
    setButtons([...buttons, { id, icon: "Star", label: "", url: "" }]);
    setCombinedOrder((p) => [...p, `c:${id}`]);
  };
  const removeButtonById = (id: string) => {
    setButtons(buttons.filter((b) => b.id !== id));
    setCombinedOrder((p) => p.filter((x) => x !== `c:${id}`));
  };
  const updateButtonById = (id: string, field: string, val: string) => {
    setButtons(buttons.map((b) => (b.id === id ? { ...b, [field]: val } : b)));
  };
  const handleSelectButtonSourceById = (id: string, val: string) => {
    if (!val) return;
    const [label, url] = val.split("|||");
    setButtons(buttons.map((b) => (b.id === id ? { ...b, label, url } : b)));
  };
  const moveCombined = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= combinedOrder.length) return;
    const updated = [...combinedOrder];
    [updated[i], updated[j]] = [updated[j], updated[i]];
    setCombinedOrder(updated);
  };
  const setCombinedPriority = (i: number, val: string) => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return;
    const target = Math.max(1, Math.min(combinedOrder.length, n)) - 1;
    if (target === i) return;
    const updated = [...combinedOrder];
    const [moved] = updated.splice(i, 1);
    updated.splice(target, 0, moved);
    setCombinedOrder(updated);
  };

  const handleSave = async () => {
    const filtered = links.filter((l) => l.label && l.url);
    const filteredButtons = buttons.filter((b) => b.icon && b.url);
    const now = new Date().toISOString();

    const { error: e1 } = await (supabase as any).from("site_config").upsert(
      { key: "nav_links", value: filtered, updated_at: now },
      { onConflict: "key" }
    );
    const { error: e2 } = await (supabase as any).from("site_config").upsert(
      { key: "nav_header", value: { title: headerTitle, subtitle: headerSubtitle }, updated_at: now },
      { onConflict: "key" }
    );
    const { error: e3 } = await (supabase as any).from("site_config").upsert(
      { key: "nav_buttons", value: filteredButtons, updated_at: now },
      { onConflict: "key" }
    );
    const { error: e4 } = await (supabase as any).from("site_config").upsert(
      { key: "nav_builtin", value: { urls: builtinUrls, enabled: builtinEnabled, order: combinedOrder }, updated_at: now },
      { onConflict: "key" }
    );

    if (e1 || e2 || e3 || e4) {
      toast({ title: "Error", description: (e1 || e2 || e3 || e4)!.message, variant: "destructive" });
      return;
    }
    toast({ title: "Navigation saved!" });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_links"] });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_header"] });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_buttons"] });
    qc.invalidateQueries({ queryKey: ["site-config", "nav_builtin"] });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Navigation</h1>
          <p className="text-sm text-muted-foreground">Manage your store navigation menu links and header</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addLink} className="active:bg-primary active:text-primary-foreground"><Plus className="h-4 w-4 mr-2" />Add Link</Button>
          <Button onClick={handleSave} className="active:bg-primary active:text-primary-foreground"><Save className="h-4 w-4 mr-2" />Save</Button>
        </div>
      </div>

      {/* Header Title & Subtitle */}
      <div className="border border-border p-4 mb-6 space-y-4">
       <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">Navbar Header (Desktop)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Title</Label>
            <Input value={headerTitle} onChange={(e) => setHeaderTitle(e.target.value)} placeholder="e.g. ROLL THE JERSEY OFFICIAL WEBSITE" />
          </div>
          <div>
            <Label className="text-xs">Subtitle</Label>
            <Input value={headerSubtitle} onChange={(e) => setHeaderSubtitle(e.target.value)} placeholder="e.g. Buy Your Dream Jersey..." />
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="border border-border divide-y divide-border">
        {links.map((link, i) => (
          <div key={i} className="p-4 flex items-center gap-4">
            <div className="flex flex-col items-center gap-1 shrink-0">
              <Button variant="ghost" size="icon" className="h-6 w-6" disabled={i === 0} onClick={() => moveLink(i, -1)}><ArrowUp className="h-3 w-3" /></Button>
              <Input
                type="number"
                min={1}
                max={links.length}
                value={i + 1}
                onChange={(e) => setLinkPriority(i, e.target.value)}
                className="h-7 w-12 text-center text-xs px-1"
                title="Priority (1 = first)"
              />
              <Button variant="ghost" size="icon" className="h-6 w-6" disabled={i === links.length - 1} onClick={() => moveLink(i, 1)}><ArrowDown className="h-3 w-3" /></Button>
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs">Pick from store</Label>
                <Select onValueChange={(v) => handleSelectSource(i, v)}>
                  <SelectTrigger><SelectValue placeholder="Select existing..." /></SelectTrigger>
                  <SelectContent className="max-h-80">
                    {linkSources?.builtin?.length ? (
                      <SelectGroup>
                        <SelectLabel>Built-in</SelectLabel>
                        {linkSources.builtin.map((o) => (
                          <SelectItem key={`b-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    ) : null}
                    {linkSources?.categories?.length ? (
                      <SelectGroup>
                        <SelectLabel>Categories</SelectLabel>
                        {linkSources.categories.map((o) => (
                          <SelectItem key={`c-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    ) : null}
                    {linkSources?.leagues?.length ? (
                      <SelectGroup>
                        <SelectLabel>Leagues</SelectLabel>
                        {linkSources.leagues.map((o) => (
                          <SelectItem key={`l-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    ) : null}
                    {linkSources?.pages?.length ? (
                      <SelectGroup>
                        <SelectLabel>Pages</SelectLabel>
                        {linkSources.pages.map((o) => (
                          <SelectItem key={`p-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>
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

      {/* Action Buttons (Right side of navbar) */}
      <div className="flex items-center justify-between mt-10 mb-3">
        <div>
           <h2 className="text-lg font-medium">Built-in Buttons</h2>
          <p className="text-xs text-muted-foreground">Edit links for the default navbar icons (Support, Account, Cart, Wishlist). Toggle to show/hide.</p>
        </div>
      </div>
      <div className="border border-border divide-y divide-border mb-8">
        {(() => {
          const meta: Record<string, { label: string; icon: string; editableUrl: boolean }> = {
            search: { label: "Search", icon: "Search", editableUrl: false },
            support: { label: "Support", icon: "Headphones", editableUrl: true },
            account: { label: "Account / Login", icon: "User", editableUrl: true },
            cart: { label: "Cart / Bag", icon: "ShoppingBag", editableUrl: true },
            wishlist: { label: "Wishlist", icon: "Heart", editableUrl: true },
          };
          return builtinOrder.map((key, i) => {
            const b = { key, ...meta[key] };
          const Icon = navIconMap[b.icon] ?? navIconMap.Star;
          return (
            <div key={b.key} className="p-4 flex items-center gap-4">
              <div className="flex flex-col items-center gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-6 w-6" disabled={i === 0} onClick={() => moveBuiltin(i, -1)}><ArrowUp className="h-3 w-3" /></Button>
                <Input
                  type="number"
                  min={1}
                  max={builtinOrder.length}
                  value={i + 1}
                  onChange={(e) => setBuiltinPriority(i, e.target.value)}
                  className="h-7 w-12 text-center text-xs px-1"
                  title="Priority (1 = first)"
                />
                <Button variant="ghost" size="icon" className="h-6 w-6" disabled={i === builtinOrder.length - 1} onClick={() => moveBuiltin(i, 1)}><ArrowDown className="h-3 w-3" /></Button>
              </div>
              <div className="flex items-center justify-center w-10 shrink-0 text-muted-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <Label className="text-xs">Button</Label>
                  <div className="text-sm font-medium py-2">{b.label}</div>
                </div>
                {b.editableUrl ? (
                  <>
                    <div>
                      <Label className="text-xs">Pick Link</Label>
                      <Select onValueChange={(v) => {
                        if (!v) return;
                        const [, url] = v.split("|||");
                        setBuiltinUrls((u) => ({ ...u, [b.key]: url }));
                      }}>
                        <SelectTrigger><SelectValue placeholder="Select existing..." /></SelectTrigger>
                        <SelectContent className="max-h-80">
                          {linkSources?.builtin?.length ? (
                            <SelectGroup>
                              <SelectLabel>Built-in</SelectLabel>
                              {linkSources.builtin.map((o) => (
                                <SelectItem key={`bi-${b.key}-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                              ))}
                            </SelectGroup>
                          ) : null}
                          {linkSources?.pages?.length ? (
                            <SelectGroup>
                              <SelectLabel>Pages</SelectLabel>
                              {linkSources.pages.map((o) => (
                                <SelectItem key={`pi-${b.key}-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                              ))}
                            </SelectGroup>
                          ) : null}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">URL</Label>
                      <Input value={builtinUrls[b.key] ?? ""} onChange={(e) => setBuiltinUrls((u) => ({ ...u, [b.key]: e.target.value }))} />
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-2 text-xs text-muted-foreground">Opens search popup (no link).</div>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-secondary cursor-pointer"
                  checked={builtinEnabled[b.key] !== false}
                  onChange={(e) => setBuiltinEnabled((s) => ({ ...s, [b.key]: e.target.checked }))}
                />
                Show
              </label>
            </div>
          );
          });
        })()}
      </div>

      {/* Custom Action Buttons */}
      <div className="flex items-center justify-between mt-10 mb-3">
        <div>
           <h2 className="text-lg font-medium">Custom Action Buttons</h2>
          <p className="text-xs text-muted-foreground">Add extra icon buttons to the right side of the desktop navbar.</p>
        </div>
        <Button variant="outline" onClick={addButton} className="active:bg-primary active:text-primary-foreground"><Plus className="h-4 w-4 mr-2" />Add Button</Button>
      </div>
      <div className="border border-border divide-y divide-border">
        {buttons.map((btn, i) => {
          const Icon = navIconMap[btn.icon] ?? navIconMap.Star;
          return (
            <div key={i} className="p-4 flex items-center gap-4">
              <div className="flex flex-col items-center gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-6 w-6" disabled={i === 0} onClick={() => moveButton(i, -1)}><ArrowUp className="h-3 w-3" /></Button>
                <Input
                  type="number"
                  min={1}
                  max={buttons.length}
                  value={i + 1}
                  onChange={(e) => setButtonPriority(i, e.target.value)}
                  className="h-7 w-12 text-center text-xs px-1"
                  title="Priority (1 = first)"
                />
                <Button variant="ghost" size="icon" className="h-6 w-6" disabled={i === buttons.length - 1} onClick={() => moveButton(i, 1)}><ArrowDown className="h-3 w-3" /></Button>
              </div>
              <div className="flex items-center justify-center w-10 shrink-0 text-muted-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs">Icon</Label>
                  <Select value={btn.icon} onValueChange={(v) => updateButton(i, "icon", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-80">
                      {navIconNames.map((name) => {
                        const I = navIconMap[name];
                        return (
                          <SelectItem key={name} value={name}>
                            <span className="flex items-center gap-2"><I className="h-4 w-4" />{name}</span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Pick Link</Label>
                  <Select onValueChange={(v) => handleSelectButtonSource(i, v)}>
                    <SelectTrigger><SelectValue placeholder="Select existing..." /></SelectTrigger>
                    <SelectContent className="max-h-80">
                      {linkSources?.builtin?.length ? (
                        <SelectGroup>
                          <SelectLabel>Built-in</SelectLabel>
                          {linkSources.builtin.map((o) => (
                            <SelectItem key={`bb-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                          ))}
                        </SelectGroup>
                      ) : null}
                      {linkSources?.pages?.length ? (
                        <SelectGroup>
                          <SelectLabel>Pages</SelectLabel>
                          {linkSources.pages.map((o) => (
                            <SelectItem key={`bp-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                          ))}
                        </SelectGroup>
                      ) : null}
                      {linkSources?.categories?.length ? (
                        <SelectGroup>
                          <SelectLabel>Categories</SelectLabel>
                          {linkSources.categories.map((o) => (
                            <SelectItem key={`bc-${o.url}`} value={`${o.label}|||${o.url}`}>{o.label}</SelectItem>
                          ))}
                        </SelectGroup>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Label (under icon)</Label>
                  <Input value={btn.label} onChange={(e) => updateButton(i, "label", e.target.value)} placeholder="e.g. Help" />
                </div>
                <div>
                  <Label className="text-xs">URL</Label>
                  <Input value={btn.url} onChange={(e) => updateButton(i, "url", e.target.value)} placeholder="e.g. /pages/contact" />
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => removeButton(i)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          );
        })}
        {buttons.length === 0 && (
          <div className="p-6 text-center text-muted-foreground text-sm">No custom buttons. Click "Add Button" to add one.</div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminNavigation;
