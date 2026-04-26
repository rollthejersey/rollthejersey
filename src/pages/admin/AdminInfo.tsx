import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const AdminInfo = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_settings" as any)
        .select("*")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  useEffect(() => {
    if (settings) {
      setUsername(settings.username ?? "");
      setEmail(settings.email ?? user?.email ?? "");
    } else if (user?.email) {
      setEmail(user.email);
    }
  }, [settings, user]);

  const saveProfile = async () => {
    if (!username.trim() || !email.trim()) {
      toast({ title: "Username and email are required", variant: "destructive" });
      return;
    }
    setSavingProfile(true);
    try {
      // Update admin_settings (username always; email mirror)
      const payload: any = { username: username.trim(), email: email.trim() };
      if (settings?.id) {
        const { error } = await supabase
          .from("admin_settings" as any)
          .update(payload)
          .eq("id", settings.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("admin_settings" as any).insert(payload);
        if (error) throw error;
      }

      // If the email changed, update the auth user — Supabase will send a
      // confirmation email to the new address before the change takes effect.
      if (user && email.trim() !== user.email) {
        const { error } = await supabase.auth.updateUser(
          { email: email.trim() },
          { emailRedirectTo: `${window.location.origin}/rtj-admin` }
        );
        if (error) throw error;
        toast({
          title: "Verification email sent",
          description: `Check ${email.trim()} to confirm the new email address.`,
        });
      } else {
        toast({ title: "Saved", description: "Admin info updated." });
      }

      qc.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.message ?? "Failed to save",
        variant: "destructive",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async () => {
    if (newPassword.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast({ title: "Password updated" });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.message ?? "Failed to update password",
        variant: "destructive",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl mb-1">Admin Info</h1>
      <p className="text-sm text-muted-foreground mb-6 font-normal">
        Manage the admin login username, email and password. Changing the email triggers a verification message to the new address.
      </p>

      <div className="grid gap-6 md:grid-cols-2 max-w-4xl">
        <section className="border border-border p-5 space-y-4">
          <h2 className="text-sm uppercase tracking-widest">Identity</h2>
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="rtj-aabir-vai"
            />
            <p className="text-xs text-muted-foreground">
              Used to sign in on the admin login page.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
            />
            <p className="text-xs text-muted-foreground">
              Real email — used for verification, password reset, and as the actual login email behind the username.
            </p>
          </div>
          <Button onClick={saveProfile} disabled={savingProfile} className="w-full">
            {savingProfile ? "Saving..." : "Save changes"}
          </Button>
        </section>

        <section className="border border-border p-5 space-y-4">
          <h2 className="text-sm uppercase tracking-widest">Password</h2>
          <div className="space-y-2">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <Button onClick={changePassword} disabled={savingPassword} className="w-full">
            {savingPassword ? "Updating..." : "Update password"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Must be at least 8 characters. You stay signed in after changing it.
          </p>
        </section>
      </div>
    </AdminLayout>
  );
};

export default AdminInfo;