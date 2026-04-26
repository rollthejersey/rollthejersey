import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import SEOHead from "@/components/SEOHead";

const AdminLogin = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    // Check role and route accordingly
    (async () => {
      const { data } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      if (data) navigate("/rtj-admin");
      else {
        await supabase.auth.signOut();
      }
    })();
  }, [user, navigate]);

  const resolveEmail = async (input: string): Promise<string> => {
    const trimmed = input.trim();
    if (trimmed.includes("@")) return trimmed;
    const { data, error } = await supabase.rpc("get_admin_email_by_username", {
      _username: trimmed,
    });
    if (error) throw error;
    if (!data) throw new Error("Unknown admin username");
    return data as string;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const email = await resolveEmail(identifier);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Verify the signed-in user is actually an admin
      const { data: sess } = await supabase.auth.getUser();
      if (sess.user) {
        const { data: isAdmin } = await supabase.rpc("has_role", {
          _user_id: sess.user.id,
          _role: "admin",
        });
        if (!isAdmin) {
          await supabase.auth.signOut();
          throw new Error("This account is not an admin");
        }
      }
      navigate("/rtj-admin");
    } catch (err: any) {
      toast({
        title: "Login failed",
        description: err?.message ?? "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (!identifier) {
      toast({ title: "Enter your username or email first", variant: "destructive" });
      return;
    }
    try {
      const email = await resolveEmail(identifier);
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast({ title: "Check your email", description: "Password reset link sent." });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message ?? "Failed", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <SEOHead title="Admin Login" description="Roll The Jersey admin login" />
      <div className="w-full max-w-sm border border-border p-8 bg-card">
        <h1 className="text-2xl mb-1 text-center">Admin</h1>
        <p className="text-xs text-muted-foreground text-center mb-6 uppercase tracking-widest">
          Roll The Jersey
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="identifier">Username or Email</Label>
            <Input
              id="identifier"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="rtj-aabir-vai"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </Button>
          <button
            type="button"
            onClick={handleForgot}
            className="block w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Forgot password?
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;