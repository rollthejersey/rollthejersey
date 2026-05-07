import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { Separator } from "@/components/ui/separator";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { cr7Base64, lh44Base64 } from "@/assets/authImages";
import logoEmail from "@/assets/logo-email.png";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import SEOHead from "@/components/SEOHead";

// Cloudflare Turnstile site key. Falls back to Cloudflare's always-passing test key in dev.
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";
const LOVABLE_HOST_SUFFIX = ".lovable.app";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgot, setIsForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileInstance | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: logoConfig } = useSiteConfig("logo");
  const logoUrl = (logoConfig as any)?.base64 || (logoConfig as any)?.url;
  const hostname = window.location.hostname;
  const isLovableHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(LOVABLE_HOST_SUFFIX);
  const canBypassCaptcha = isLovableHost && turnstileError === "110200";

  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });
    setGoogleLoading(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isForgot) {
      // Use branded password-reset email (Resend-powered) instead of default Supabase mailer
      const { error } = await supabase.functions.invoke("request-password-reset", {
        body: { email, redirectTo: `${window.location.origin}/reset-password` },
      });
      setLoading(false);
      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Check your email", description: "If an account exists for this email, a password reset link has been sent." });
        setIsForgot(false);
      }
      return;
    }

    if (isLogin) {
      if (!captchaToken && !canBypassCaptcha) {
        setLoading(false);
        toast({ title: "Verification required", description: "Please complete the captcha.", variant: "destructive" });
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
        ...(captchaToken ? { options: { captchaToken } } : {}),
      });
      setLoading(false);
      captchaRef.current?.reset();
      setCaptchaToken(null);
      if (error) {
        const msg = /invalid login credentials|invalid_credentials|invalid email or password/i.test(error.message)
          ? "Wrong credentials. Please check your email and password."
          : error.message;
        toast({ title: "Error", description: msg, variant: "destructive" });
      } else {
        navigate("/");
      }
    } else {
      if (!captchaToken && !canBypassCaptcha) {
        setLoading(false);
        toast({ title: "Verification required", description: "Please complete the captcha.", variant: "destructive" });
        return;
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin,
          ...(captchaToken ? { captchaToken } : {}),
        },
      });
      setLoading(false);
      captchaRef.current?.reset();
      setCaptchaToken(null);
      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Account created", description: "Check your email to confirm." });
      }
    }
  };

  const formContent = (
    <div className="w-full max-w-sm space-y-6 mx-auto">
      <div className="text-center">
        <Link to="/" className="inline-flex items-center gap-1 text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors mb-4">
          ← Back to Home
        </Link>
        <div>
          <img src={logoEmail} alt="Roll The Jersey" className="h-32 w-auto object-contain inline-block" />
        </div>
      </div>
      <div className="text-center lg:text-left">
        <h1 className="text-2xl font-semibold tracking-tight">
          {isForgot ? "Reset Password" : isLogin ? "Sign In" : "Create Account"}
        </h1>
        <p className="text-muted-foreground mt-2 text-base font-normal">
          {isForgot
            ? "Enter your email to receive a reset link"
            : isLogin
            ? "Welcome back to Roll The Jersey"
            : "Join Roll The Jersey"}
        </p>
      </div>

      {!isForgot && (
        <>
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2 bg-secondary text-secondary-foreground relative overflow-hidden before:absolute before:inset-0 before:bg-background before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)]"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
          >
            <span className="relative z-10 inline-flex items-center gap-2 text-sm">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              {googleLoading ? "Connecting..." : "Continue with Google"}
            </span>
          </Button>

          <div className="relative">
            <Separator />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-3 text-xs text-muted-foreground uppercase tracking-wider">
              or
            </span>
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && !isForgot && (
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {!isForgot && (
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>
        )}
        {!isForgot && (
          <div className="space-y-3">
            {!canBypassCaptcha && (
              <div className="flex justify-center">
                <Turnstile
                  ref={captchaRef}
                  siteKey={TURNSTILE_SITE_KEY.trim()}
                  onSuccess={(token) => {
                    setCaptchaToken(token);
                    setTurnstileError(null);
                  }}
                  onExpire={() => setCaptchaToken(null)}
                  onError={(error) => {
                    setCaptchaToken(null);
                    setTurnstileError(typeof error === "string" ? error : "Turnstile failed to load");
                  }}
                  options={{ theme: "light" }}
                />
              </div>
            )}
            {turnstileError === "110200" && (
              <p className="text-center text-xs text-destructive">
                Turnstile is blocked on {hostname}. Add this hostname in Cloudflare Turnstile hostnames.
              </p>
            )}
          </div>
        )}
        <Button type="submit" className="w-full" disabled={loading} arrow>
          {loading ? "Loading..." : isForgot ? "Send Reset Link" : isLogin ? "Sign In" : "Create Account"}
        </Button>
      </form>
      <div className="text-center lg:text-left space-y-2">
        {!isForgot && (
          <button onClick={() => { setIsForgot(true); setCaptchaToken(null); setTurnstileError(null); captchaRef.current?.reset(); }} className="text-muted-foreground hover:text-foreground transition-colors text-sm font-normal">
            Forgot password?
          </button>
        )}
        <div>
           <button
             onClick={() => { setIsLogin(!isLogin); setIsForgot(false); setCaptchaToken(null); setTurnstileError(null); captchaRef.current?.reset(); }}
             className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
           >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );

  // Sign In: image LEFT, form RIGHT
  // Sign Up: form LEFT, image RIGHT
  const currentImage = isLogin ? cr7Base64 : lh44Base64;

  return (
    <div className="min-h-screen flex animate-fade-in">
      <SEOHead
        title={isForgot ? "Reset Password" : isLogin ? "Sign In" : "Create Account"}
        description="Sign in or create an account at Roll The Jersey to shop premium sports jerseys."
        url="/auth"
        noindex
      />
      {/* Desktop split layout */}
      <div className="hidden lg:flex w-full">
        {isLogin || isForgot ? (
          <>
            {/* CR7 left */}
            <div className="w-1/2 relative overflow-hidden bg-background">
              <img
                src={currentImage}
                alt=""
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover scale-105"
              />
              {/* Smooth blurred fade on the right edge */}
              <div
                className="absolute inset-y-0 right-0 w-56 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to right, hsl(var(--background) / 0) 0%, hsl(var(--background) / 0.15) 25%, hsl(var(--background) / 0.45) 50%, hsl(var(--background) / 0.75) 75%, hsl(var(--background)) 100%)",
                  backdropFilter: "blur(16px)",
                  WebkitBackdropFilter: "blur(16px)",
                  maskImage:
                    "linear-gradient(to right, transparent 0%, black 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, black 100%)",
                }}
              />
            </div>
            {/* Form right */}
            <div className="w-1/2 flex items-center justify-center px-8">
              {formContent}
            </div>
          </>
        ) : (
          <>
            {/* Form left */}
            <div className="w-1/2 flex items-center justify-center px-8">
              {formContent}
            </div>
            {/* LH44 right */}
            <div className="w-1/2 relative overflow-hidden bg-background">
              <img
                src={currentImage}
                alt=""
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover scale-105"
              />
              {/* Smooth blurred fade on the left edge */}
              <div
                className="absolute inset-y-0 left-0 w-56 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to left, hsl(var(--background) / 0) 0%, hsl(var(--background) / 0.15) 25%, hsl(var(--background) / 0.45) 50%, hsl(var(--background) / 0.75) 75%, hsl(var(--background)) 100%)",
                  backdropFilter: "blur(16px)",
                  WebkitBackdropFilter: "blur(16px)",
                  maskImage:
                    "linear-gradient(to left, transparent 0%, black 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to left, transparent 0%, black 100%)",
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Mobile: form only, centered */}
      <div className="flex lg:hidden w-full items-center justify-center px-4 py-12">
        {formContent}
      </div>
    </div>
  );
};

export default Auth;
