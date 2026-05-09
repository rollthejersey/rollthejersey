import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Mail, Phone, MapPin, Send, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { useSEOConfig } from "@/hooks/useSEO";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { DEFAULT_CONTACT_PAGE, type ContactPageConfig } from "@/pages/admin/ContactPageAdmin";

const platformIcons: Record<string, string> = {
  facebook: "https://cdn.simpleicons.org/facebook/1877F2",
  instagram: "https://cdn.simpleicons.org/instagram/E4405F",
  whatsapp: "https://cdn.simpleicons.org/whatsapp/25D366",
  telegram: "https://cdn.simpleicons.org/telegram/26A5E4",
  messenger: "https://cdn.simpleicons.org/messenger/00B2FF",
  discord: "https://cdn.simpleicons.org/discord/5865F2",
  twitter: "https://cdn.simpleicons.org/x/000000",
  youtube: "https://cdn.simpleicons.org/youtube/FF0000",
  tiktok: "https://cdn.simpleicons.org/tiktok/000000",
  linkedin: "https://cdn.simpleicons.org/linkedin/0A66C2",
};

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Subject is required").max(200),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
});

type FormState = z.infer<typeof contactSchema>;

const initialForm: FormState = { name: "", email: "", phone: "", subject: "", message: "" };

const Contact = () => {
  const [searchParams] = useSearchParams();
  const productRef = searchParams.get("product") || "";
  const subjectParam = searchParams.get("subject") || "";
  const [form, setForm] = useState<FormState>(() => ({
    ...initialForm,
    subject: subjectParam,
    message: productRef ? `Regarding product: ${productRef}\n\n` : "",
  }));
  useEffect(() => {
    if (subjectParam || productRef) {
      setForm((f) => ({
        ...f,
        subject: subjectParam || f.subject,
        message: productRef && !f.message.includes(productRef)
          ? `Regarding product: ${productRef}\n\n${f.message}`
          : f.message,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectParam, productRef]);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { data: seo } = useSEOConfig("contact");

  const { data: cfg } = useQuery({
    queryKey: ["site-config", "contact_page"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "contact_page")
        .maybeSingle();
      return { ...DEFAULT_CONTACT_PAGE, ...((data?.value ?? {}) as Partial<ContactPageConfig>) } as ContactPageConfig;
    },
  });
  const c = cfg ?? DEFAULT_CONTACT_PAGE;

  const { data: socials } = useQuery({
    queryKey: ["contact-social-links"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("social_links")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      return (data ?? []) as Array<{ id: string; platform: string; url: string }>;
    },
  });

  const email = c.email;
  const phone = c.phone;
  const address = c.address;

  const update = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      const next: Partial<Record<keyof FormState, string>> = {};
      parsed.error.issues.forEach((i) => {
        const k = i.path[0] as keyof FormState;
        if (!next[k]) next[k] = i.message;
      });
      setErrors(next);
      return;
    }
    setSubmitting(true);
    try {
      const subject = `[Contact Form] ${parsed.data.subject}`;
      const phoneLine = parsed.data.phone ? `Phone: ${parsed.data.phone}\n` : "";
      const text = `Name: ${parsed.data.name}\nEmail: ${parsed.data.email}\n${phoneLine}\n${parsed.data.message}`;
      const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#171717;">
          <h2 style="margin:0 0 12px;">New contact form submission</h2>
          <p><strong>Name:</strong> ${escapeHtml(parsed.data.name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(parsed.data.email)}</p>
          ${parsed.data.phone ? `<p><strong>Phone:</strong> ${escapeHtml(parsed.data.phone)}</p>` : ""}
          <p><strong>Subject:</strong> ${escapeHtml(parsed.data.subject)}</p>
          <hr style="border:none;border-top:1px solid #e5e5e5;margin:16px 0;" />
          <p style="white-space:pre-wrap;">${escapeHtml(parsed.data.message)}</p>
        </div>`;

      const { error } = await (supabase as any).from("emails").insert({
        direction: "inbound",
        from_email: parsed.data.email,
        from_name: parsed.data.name,
        to_email: email,
        subject,
        text_body: text,
        html_body: html,
        status: "unread",
        raw: { source: "contact_form", phone: parsed.data.phone || null },
      });
      if (error) throw error;
      setSubmitted(true);
      setForm(initialForm);
      toast.success("Message sent. We'll get back to you soon.");
    } catch (err: any) {
      console.error(err);
      toast.error("Could not send your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: "Contact Roll The Jersey",
      url: `${BASE_URL}/contact`,
      mainEntity: {
        "@type": "Organization",
        name: "Roll The Jersey",
        email,
        telephone: phone,
        address: { "@type": "PostalAddress", streetAddress: address },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
        { "@type": "ListItem", position: 2, name: "Contact", item: `${BASE_URL}/contact` },
      ],
    },
  ];

  return (
    <MainLayout>
      <SEOHead
        title={seo?.title || "Contact Roll The Jersey"}
        description={seo?.description || "Contact Roll The Jersey for jersey orders, sizing help, delivery questions, partnerships and product support in Bangladesh."}
        keywords={seo?.keywords || "Roll The Jersey contact, jersey order help, Bangladesh jersey store support, football jersey customer service"}
        image={seo?.ogImage || undefined}
        url={seo?.canonicalUrl || "/contact"}
        jsonLd={ld}
      />

      <section className="border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24 text-center">
          <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">{c.hero_eyebrow}</p>
          <h1 className="text-4xl md:text-6xl tracking-tight mb-4 font-semibold">{c.hero_title}</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">{c.hero_subtitle}</p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-5 gap-10 lg:gap-16">
        {/* Info */}
        <aside className="lg:col-span-2 space-y-8">
          <div>
            <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-6">{c.info_eyebrow}</h2>
            <ul className="space-y-6">
              <li className="flex gap-4">
                <span className="shrink-0 w-10 h-10 border border-border flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Email</p>
                  <a href={`mailto:${email}`} className="hover:underline break-all">{email}</a>
                </div>
              </li>
              {c.show_phone && <li className="flex gap-4">
                <span className="shrink-0 w-10 h-10 border border-border flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Phone</p>
                  <a href={`tel:${phone.replace(/\s+/g, "")}`} className="hover:underline">{phone}</a>
                </div>
              </li>}
              {c.show_address && <li className="flex gap-4">
                <span className="shrink-0 w-10 h-10 border border-border flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Address</p>
                  <p>{address}</p>
                </div>
              </li>}
            </ul>
          </div>

          {c.show_socials && socials && socials.length > 0 && (
            <div>
              <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">{c.follow_label}</h2>
              <div className="flex flex-wrap gap-3">
                {socials.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={s.platform}
                    title={s.platform}
                    className="w-11 h-11 border border-border flex items-center justify-center hover:bg-secondary transition-colors"
                  >
                    {platformIcons[s.platform] ? (
                      <img src={platformIcons[s.platform]} alt={s.platform} className="h-5 w-5" />
                    ) : (
                      <span className="text-xs uppercase tracking-widest capitalize">{s.platform}</span>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}

          {c.show_hours && (
            <div className="border-t border-border pt-6 text-sm text-muted-foreground">
              <p className="uppercase tracking-widest text-xs text-foreground mb-2">{c.hours_label}</p>
              <p>{c.hours_value}</p>
            </div>
          )}
        </aside>

        {/* Form */}
        <div className="lg:col-span-3">
          {submitted ? (
            <div className="border border-border p-10 text-center">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-4" />
              <h3 className="text-2xl uppercase tracking-tight mb-2">{c.success_title}</h3>
              <p className="text-muted-foreground mb-6">{c.success_message}</p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-6 py-3 text-xs uppercase tracking-widest border border-foreground hover:bg-foreground hover:text-background transition-colors"
              >
                {c.success_cta_label}
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-6 border border-border p-6 md:p-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="name" className="text-xs uppercase tracking-widest">{c.form_name_label} *</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={update("name")}
                    className="mt-2 rounded-none border-foreground/20 focus-visible:ring-0 focus-visible:border-foreground"
                    autoComplete="name"
                  />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                </div>
                <div>
                  <Label htmlFor="email" className="text-xs uppercase tracking-widest">{c.form_email_label} *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    className="mt-2 rounded-none border-foreground/20 focus-visible:ring-0 focus-visible:border-foreground"
                    autoComplete="email"
                  />
                  {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="phone" className="text-xs uppercase tracking-widest">{c.form_phone_label}</Label>
                  <Input
                    id="phone"
                    value={form.phone}
                    onChange={update("phone")}
                    className="mt-2 rounded-none border-foreground/20 focus-visible:ring-0 focus-visible:border-foreground"
                    autoComplete="tel"
                  />
                  {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
                </div>
                <div>
                  <Label htmlFor="subject" className="text-xs uppercase tracking-widest">{c.form_subject_label} *</Label>
                  <Input
                    id="subject"
                    value={form.subject}
                    onChange={update("subject")}
                    className="mt-2 rounded-none border-foreground/20 focus-visible:ring-0 focus-visible:border-foreground"
                  />
                  {errors.subject && <p className="text-xs text-destructive mt-1">{errors.subject}</p>}
                </div>
              </div>

              <div>
                <Label htmlFor="message" className="text-xs uppercase tracking-widest">{c.form_message_label} *</Label>
                <Textarea
                  id="message"
                  rows={6}
                  value={form.message}
                  onChange={update("message")}
                  className="mt-2 rounded-none border-foreground/20 focus-visible:ring-0 focus-visible:border-foreground resize-none"
                />
                {errors.message && <p className="text-xs text-destructive mt-1">{errors.message}</p>}
                <p className="text-xs text-muted-foreground mt-1">{form.message.length}/2000</p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group relative overflow-hidden w-full md:w-auto px-10 py-4 text-xs uppercase tracking-widest bg-secondary text-secondary-foreground border-foreground transition-colors disabled:opacity-60 before:absolute before:inset-0 before:bg-background before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)] border border-[#e6e6e6]"
              >
                <span className="relative z-10 inline-flex items-center justify-center gap-2 text-foreground">
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> {c.form_submit_loading_label}
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> {c.form_submit_label}
                    </>
                  )}
                </span>
              </button>
            </form>
          )}
        </div>
      </section>
    </MainLayout>
  );
};

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default Contact;