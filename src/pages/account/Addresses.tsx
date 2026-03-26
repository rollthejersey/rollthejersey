import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";
import AccountLayout from "./AccountLayout";

interface Address {
  id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  postal_code: string | null;
  country: string;
  is_default: boolean;
}

const Addresses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ label: "Home", line1: "", line2: "", city: "", postal_code: "" });

  const fetchAddresses = async () => {
    if (!user) return;
    const { data } = await supabase.from("addresses").select("*").eq("user_id", user.id).order("created_at");
    setAddresses((data ?? []) as Address[]);
  };

  useEffect(() => { fetchAddresses(); }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("addresses").insert({ user_id: user!.id, ...form });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else { setOpen(false); setForm({ label: "Home", line1: "", line2: "", city: "", postal_code: "" }); fetchAddresses(); }
  };

  const handleDelete = async (id: string) => {
    await supabase.from("addresses").delete().eq("id", id);
    fetchAddresses();
  };

  return (
    <AccountLayout>
      <div className="flex items-center justify-between mb-6">
        <h2>Addresses</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Address</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Address</DialogTitle></DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2"><Label>Label</Label><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Address Line 1</Label><Input value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Address Line 2</Label><Input value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></div>
                <div className="space-y-2"><Label>Postal Code</Label><Input value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></div>
              </div>
              <Button type="submit" className="w-full">Save Address</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {addresses.length === 0 ? (
        <p className="text-muted-foreground font-light">No saved addresses.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div key={addr.id} className="border border-border p-4 space-y-1">
              <div className="flex justify-between items-start">
                <span className="text-sm font-medium">{addr.label}</span>
                <button onClick={() => handleDelete(addr.id)}><Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" /></button>
              </div>
              <p className="text-sm font-light">{addr.line1}</p>
              {addr.line2 && <p className="text-sm font-light">{addr.line2}</p>}
              <p className="text-sm font-light">{addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ""}</p>
            </div>
          ))}
        </div>
      )}
    </AccountLayout>
  );
};

export default Addresses;
