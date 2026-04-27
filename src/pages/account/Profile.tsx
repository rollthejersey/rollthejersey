import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Camera } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Cropper from "react-easy-crop";
import AccountLayout from "./AccountLayout";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

async function getCroppedImg(imageSrc: string, pixelCrop: { x: number; y: number; width: number; height: number }): Promise<string> {
  const image = new window.Image();
  image.crossOrigin = "anonymous";
  await new Promise<void>((res, rej) => { image.onload = () => res(); image.onerror = rej; image.src = imageSrc; });
  const canvas = document.createElement("canvas");
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return canvas.toDataURL("image/png");
}

const Profile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [otpStep, setOtpStep] = useState<"idle" | "verify">("idle");
  const [otpCode, setOtpCode] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropImage, setCropImage] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("user_id", user.id).single().then(({ data }) => {
      if (data) {
        setFullName(data.full_name ?? "");
        setPhone(data.phone ?? "");
        setAvatarUrl(data.avatar_url ?? "");
      }
    });
  }, [user]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Auto-paste OTP from clipboard when user returns to the verify screen
  const tryReadClipboardOtp = useCallback(async () => {
    if (otpStep !== "verify") return;
    try {
      if (!navigator.clipboard?.readText) return;
      const text = (await navigator.clipboard.readText()).trim();
      const match = text.match(/\b(\d{6})\b/);
      if (match && match[1] !== otpCode) {
        setOtpCode(match[1]);
        toast({ title: "Code pasted from clipboard" });
      }
    } catch {
      // Clipboard permission denied or unavailable — silent fallback to manual entry
    }
  }, [otpStep, otpCode, toast]);

  useEffect(() => {
    if (otpStep !== "verify") return;
    // Try once on mount of verify step
    tryReadClipboardOtp();
    const onFocus = () => tryReadClipboardOtp();
    const onVisibility = () => { if (document.visibilityState === "visible") tryReadClipboardOtp(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [otpStep, tryReadClipboardOtp]);

  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleFileSelected = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropImage(reader.result as string);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelected(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) handleFileSelected(file);
  };

  const handleSaveCrop = async () => {
    if (!croppedAreaPixels) return;
    try {
      const croppedDataUrl = await getCroppedImg(cropImage, croppedAreaPixels);
      setAvatarUrl(croppedDataUrl);
      setCropDialogOpen(false);
      const { error } = await supabase.from("profiles").update({ avatar_url: croppedDataUrl }).eq("user_id", user!.id);
      if (error) {
        toast({ title: "Error uploading avatar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Profile picture updated" });
        qc.invalidateQueries({ queryKey: ["profile"] });
      }
    } catch {
      setAvatarUrl(cropImage);
      setCropDialogOpen(false);
      await supabase.from("profiles").update({ avatar_url: cropImage }).eq("user_id", user!.id);
      toast({ title: "Profile picture updated" });
      qc.invalidateQueries({ queryKey: ["profile"] });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from("profiles").update({ full_name: fullName, phone }).eq("user_id", user!.id);
    setLoading(false);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Profile updated" });
      qc.invalidateQueries({ queryKey: ["profile"] });
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || newEmail === user?.email) {
      toast({ title: "Enter a different email address", variant: "destructive" });
      return;
    }
    setEmailLoading(true);
    const { data, error } = await supabase.functions.invoke("request-email-change", {
      body: { newEmail },
    });
    setEmailLoading(false);
    if (error || (data as any)?.error) {
      const msg = (data as any)?.error || error?.message || "Failed to send code";
      const retry = (data as any)?.retryAfterSeconds;
      const desc = retry
        ? `${msg} Try again in ${Math.ceil(retry / 60)} min ${retry % 60}s.`
        : msg;
      toast({ title: "Error", description: desc, variant: "destructive" });
      return;
    }
    setPendingEmail(newEmail);
    setOtpStep("verify");
    setOtpCode("");
    setResendCooldown(600); // 10-minute cooldown matches server
    toast({
      title: "Code sent",
      description: `We've sent a 6-digit code to ${newEmail}. Copy it from your email — it will paste automatically when you return.`,
    });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 6) return;
    setEmailLoading(true);
    const { data, error } = await supabase.functions.invoke("verify-email-change", {
      body: { code: otpCode },
    });
    setEmailLoading(false);
    if (error || (data as any)?.error) {
      const msg = (data as any)?.error || error?.message || "Verification failed";
      toast({ title: "Error", description: msg, variant: "destructive" });
      setOtpCode("");
      return;
    }
    toast({
      title: "Email updated",
      description: `Your email is now ${(data as any)?.newEmail || pendingEmail}. Please sign in again.`,
    });
    setOtpStep("idle");
    setNewEmail("");
    setPendingEmail("");
    setOtpCode("");
    // Sign out — the session's email claim is stale and a fresh login is cleanest.
    setTimeout(async () => {
      await supabase.auth.signOut();
      window.location.href = "/auth";
    }, 1500);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || !pendingEmail) return;
    setEmailLoading(true);
    const { data, error } = await supabase.functions.invoke("request-email-change", {
      body: { newEmail: pendingEmail },
    });
    setEmailLoading(false);
    if (error || (data as any)?.error) {
      const msg = (data as any)?.error || error?.message || "Failed to resend";
      const retry = (data as any)?.retryAfterSeconds;
      const desc = retry
        ? `${msg} Try again in ${Math.ceil(retry / 60)} min ${retry % 60}s.`
        : msg;
      toast({ title: "Error", description: desc, variant: "destructive" });
      if (retry) setResendCooldown(retry);
      return;
    }
    setResendCooldown(600);
    setOtpCode("");
    toast({ title: "New code sent", description: `Check ${pendingEmail}.` });
  };

  const handleCancelOtp = () => {
    setOtpStep("idle");
    setOtpCode("");
    setPendingEmail("");
  };

  const initials = fullName
    ? fullName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? "U";

  return (
    <AccountLayout>
      <h2 className="mb-6 text-center">Profile</h2>

      {/* Centered Avatar */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <div
          className="relative group cursor-pointer"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <Avatar className="h-24 w-24">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt="Profile picture" /> : null}
            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
          </Avatar>
          <div className="absolute inset-0 flex items-center justify-center bg-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
            <Camera className="h-5 w-5 text-background" />
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
        </div>
        <p className="text-sm text-muted-foreground font-normal">Click or drag & drop to upload</p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={user?.email ?? ""} disabled />
        </div>
        <div className="space-y-2">
          <Label>Full Name</Label>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Phone</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Saving..." : "Save Changes"}
        </Button>
      </form>

      {/* Change email */}
      <div className="mt-10 pt-8 border-t border-border">
        <h3 className="text-base mb-1 font-medium">Change email address</h3>
        {otpStep === "idle" ? (
          <>
            <p className="text-muted-foreground mb-4 text-sm">We'll send a 6-digit code to your new email. Enter it here to finalize the change.</p>
            <form onSubmit={handleChangeEmail} className="space-y-3">
              <Input
                type="email"
                placeholder="new-email@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              <Button type="submit" disabled={emailLoading} className="w-full">
                {emailLoading ? "Sending..." : "SEND VERIFICATION CODE"}
              </Button>
            </form>
          </>
        ) : (
          <>
            <p className="text-muted-foreground mb-4 text-sm">
              Enter the 6-digit code we sent to <span className="text-foreground font-medium">{pendingEmail}</span>. Code expires in 10 minutes.
            </p>
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button type="submit" disabled={emailLoading || otpCode.length !== 6} className="w-full">
                {emailLoading ? "Verifying..." : "CONFIRM EMAIL CHANGE"}
              </Button>
              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={handleCancelOtp}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || emailLoading}
                  className="text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0
                    ? `Resend in ${Math.floor(resendCooldown / 60)}:${String(resendCooldown % 60).padStart(2, "0")}`
                    : "Resend code"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* Crop Dialog */}
      <Dialog open={cropDialogOpen} onOpenChange={setCropDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Crop Profile Picture</DialogTitle></DialogHeader>
          <div className="relative w-full h-[300px] bg-secondary">
            {cropImage && (
              <Cropper
                image={cropImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            )}
          </div>
          <div className="flex items-center gap-3">
            <Label className="text-xs">Zoom</Label>
            <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCropDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCrop}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AccountLayout>
  );
};

export default Profile;
