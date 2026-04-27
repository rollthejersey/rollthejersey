import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "@/components/layout/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Save, ExternalLink, Inbox, FileEdit } from "lucide-react";

export type ContactPageConfig = {
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  info_eyebrow: string;
  email: string;
  phone: string;
  address: string;
  hours_label: string;
  hours_value: string;
  follow_label: string;
  form_name_label: string;
  form_email_label: string;
  form_phone_label: string;
  form_subject_label: string;
  form_message_label: string;
  form_submit_label: string;
  form_submit_loading_label: string;
  success_title: string;
  success_message: string;
  success_cta_label: string;
  show_phone: boolean;
  show_address: boolean;
  show_hours: boolean;
  show_socials: boolean;
};

export const DEFAULT_CONTACT_PAGE: ContactPageConfig = {
  hero_eyebrow: "Get in touch",
  hero_title: "Contact Us",
  hero_subtitle:
    "Questions about a kit, an order, or working with us? Drop us a line — we usually reply within 24 hours.",
  info_eyebrow: "Reach us at",
  email: "support@rollthejersey.com",
  phone: "+880 1234 567890",
  address: "Dhaka, Bangladesh",
  hours_label: "Support hours",
  hours_value: "Sun – Thu · 10:00 – 19:00 (GMT+6)",
  follow_label: "Follow",
  form_name_label: "Name",
  form_email_label: "Email",
  form_phone_label: "Phone (optional)",
  form_subject_label: "Subject",
  form_message_label: "Message",
  form_submit_label: "Send Message",
  form_submit_loading_label: "Sending",
  success_title: "Message received",
  success_message: "Thanks for getting in touch. We'll reply to your email within 24 hours.",
  success_cta_label: "Send another message",
  show_phone: true,
  show_address: true,
  show_hours: true,
  show_socials: true,
};

const ContactPageAdmin = () => {
  const { toast } = useToast();
  const [cfg, setCfg] = useState<ContactPageConfig>(DEFAULT_CONTACT_PAGE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "contact_page")
        .maybeSingle();
      if (data?.value) setCfg({ ...DEFAULT_CONTACT_PAGE, ...(data.value as any) });
      setLoading(false);
    })();
  }, []);

  const set = <K extends keyof ContactPageConfig>(k: K, v: ContactPageConfig[K]) =>
    setCfg((c) => ({ ...c, [k]: v }));

  const save = async () => {
    setSaving(true);
    const { error } = await (supabase as any).from("site_config").upsert(
      { key: "contact_page", value: cfg as any, updated_at: new Date().toISOString() },
      { onConflict: "key" },
    );
    setSaving(false);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else toast({ title: "Contact page saved ✓" });
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-sm text-muted-foreground">Loading…</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl">Inbox</h1>
          <p className="text-sm text-muted-foreground">Manage customer messages and the public Contact page</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/contact" target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> View page
            </a>
          </Button>
          <Button onClick={save} disabled={saving} size="sm">
            <Save className="h-3.5 w-3.5 mr-1.5" /> {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mb-6">
        <Link
          to="/rtj-admin/emails"
          className="px-4 py-2 text-sm border-b-2 border-transparent text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
        >
          <Inbox className="h-3.5 w-3.5" /> Messages
        </Link>
        <Link
          to="/rtj-admin/emails/contact-page"
          className="px-4 py-2 text-sm border-b-2 border-foreground text-foreground inline-flex items-center gap-1.5"
        >
          <FileEdit className="h-3.5 w-3.5" /> Contact Page
        </Link>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="border border-border rounded-lg p-5 space-y-4">
          <h2 className="text-sm uppercase tracking-widest text-muted-foreground">Hero</h2>
          <div>
            <Label>Eyebrow</Label>
            <Input value={cfg.hero_eyebrow} onChange={(e) => set("hero_eyebrow", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Title</Label>
            <Input value={cfg.hero_title} onChange={(e) => set("hero_title", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Subtitle</Label>
            <Textarea
              rows={3}
              value={cfg.hero_subtitle}
              onChange={(e) => set("hero_subtitle", e.target.value)}
              className="mt-1 resize-none"
            />
          </div>
        </section>

        <section className="border border-border rounded-lg p-5 space-y-4">
          <h2 className="text-sm uppercase tracking-widest text-muted-foreground">Contact info</h2>
          <div>
            <Label>Section eyebrow</Label>
            <Input value={cfg.info_eyebrow} onChange={(e) => set("info_eyebrow", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={cfg.email} onChange={(e) => set("email", e.target.value)} className="mt-1" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <Label>Phone</Label>
              <Input value={cfg.phone} onChange={(e) => set("phone", e.target.value)} className="mt-1" />
            </div>
            <div className="flex flex-col items-center pt-5">
              <Switch checked={cfg.show_phone} onCheckedChange={(v) => set("show_phone", v)} />
              <span className="text-[10px] mt-1 text-muted-foreground">Show</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <Label>Address</Label>
              <Input value={cfg.address} onChange={(e) => set("address", e.target.value)} className="mt-1" />
            </div>
            <div className="flex flex-col items-center pt-5">
              <Switch checked={cfg.show_address} onCheckedChange={(v) => set("show_address", v)} />
              <span className="text-[10px] mt-1 text-muted-foreground">Show</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 grid grid-cols-2 gap-2">
              <div>
                <Label>Hours label</Label>
                <Input value={cfg.hours_label} onChange={(e) => set("hours_label", e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Hours value</Label>
                <Input value={cfg.hours_value} onChange={(e) => set("hours_value", e.target.value)} className="mt-1" />
              </div>
            </div>
            <div className="flex flex-col items-center pt-5">
              <Switch checked={cfg.show_hours} onCheckedChange={(v) => set("show_hours", v)} />
              <span className="text-[10px] mt-1 text-muted-foreground">Show</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-border">
            <div>
              <Label className="block">Show social links</Label>
              <p className="text-xs text-muted-foreground mt-1">Pulled from Social Links admin</p>
            </div>
            <Switch checked={cfg.show_socials} onCheckedChange={(v) => set("show_socials", v)} />
          </div>
          <div>
            <Label>Follow label</Label>
            <Input value={cfg.follow_label} onChange={(e) => set("follow_label", e.target.value)} className="mt-1" />
          </div>
        </section>

        <section className="border border-border rounded-lg p-5 space-y-4 lg:col-span-2">
          <h2 className="text-sm uppercase tracking-widest text-muted-foreground">Form labels</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Name</Label><Input value={cfg.form_name_label} onChange={(e) => set("form_name_label", e.target.value)} className="mt-1" /></div>
            <div><Label>Email</Label><Input value={cfg.form_email_label} onChange={(e) => set("form_email_label", e.target.value)} className="mt-1" /></div>
            <div><Label>Phone</Label><Input value={cfg.form_phone_label} onChange={(e) => set("form_phone_label", e.target.value)} className="mt-1" /></div>
            <div><Label>Subject</Label><Input value={cfg.form_subject_label} onChange={(e) => set("form_subject_label", e.target.value)} className="mt-1" /></div>
            <div className="md:col-span-2"><Label>Message</Label><Input value={cfg.form_message_label} onChange={(e) => set("form_message_label", e.target.value)} className="mt-1" /></div>
            <div><Label>Submit button</Label><Input value={cfg.form_submit_label} onChange={(e) => set("form_submit_label", e.target.value)} className="mt-1" /></div>
            <div><Label>Submit (loading)</Label><Input value={cfg.form_submit_loading_label} onChange={(e) => set("form_submit_loading_label", e.target.value)} className="mt-1" /></div>
          </div>
        </section>

        <section className="border border-border rounded-lg p-5 space-y-4 lg:col-span-2">
          <h2 className="text-sm uppercase tracking-widest text-muted-foreground">Success screen</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Title</Label><Input value={cfg.success_title} onChange={(e) => set("success_title", e.target.value)} className="mt-1" /></div>
            <div><Label>CTA label</Label><Input value={cfg.success_cta_label} onChange={(e) => set("success_cta_label", e.target.value)} className="mt-1" /></div>
            <div className="md:col-span-2"><Label>Message</Label><Textarea rows={3} value={cfg.success_message} onChange={(e) => set("success_message", e.target.value)} className="mt-1 resize-none" /></div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};

export default ContactPageAdmin;