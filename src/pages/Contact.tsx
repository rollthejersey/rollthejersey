import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Mail, Phone, MapPin, Send, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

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
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const { data: contactInfo } = useQuery({
    queryKey: ["site-config", "contact_info"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("site_config")
        .select("value")
        .eq("key", "contact_info")
        .maybeSingle();
      return (data?.value ?? {}) as { email?: string; phone?: string; address?: string; hours?: string };
    },
  });

  const { data: socials } = useQuery({
    queryKey: ["contact-social-links"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("social_links")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      return (data ?? []) as Array<{ id: string; name: string; url: string; icon?: string }>;
    },
  });

  const email = contactInfo?.email || "support@rollthejersey.com";
  const phone = contactInfo?.phone || "+880 1234 567890";
  const address = contactInfo?.address || "Dhaka, Bangladesh";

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
        title="Contact Us | Roll The Jersey"
        description="Get in touch with Roll The Jersey. Reach out about orders, products, partnerships or general questions and we'll respond within 24 hours."
        url="/contact"
        jsonLd={ld}
      />

      <section className="border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24 text-center">
          <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">Get in touch</p>
          <h1 className="text-4xl md:text-6xl uppercase tracking-tight mb-4">Contact Us</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Questions about a kit, an order, or working with us? Drop us a line — we usually reply within 24 hours.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-5 gap-10 lg:gap-16">
        {/* Info */}
        <aside className="lg:col-span-2 space-y-8">
          <div>
            <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-6">Reach us at</h2>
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
              <li className="flex gap-4">
                <span className="shrink-0 w-10 h-10 border border-border flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Phone</p>
                  <a href={`tel:${phone.replace(/\s+/g, "")}`} className="hover:underline">{phone}</a>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-10 h-10 border border-border flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Address</p>
                  <p>{address}</p>
                </div>
              </li>
            </ul>
          </div>

          {socials && socials.length > 0 && (
            <div>
              <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">Follow</h2>
              <div className="flex flex-wrap gap-3">
                {socials.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="px-4 py-2 border border-border text-xs uppercase tracking-widest hover:bg-foreground hover:text-background transition-colors"
                  >
                    {s.name}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-border pt-6 text-sm text-muted-foreground">
            <p className="uppercase tracking-widest text-xs text-foreground mb-2">Support hours</p>
            <p>Sun – Thu · 10:00 – 19:00 (GMT+6)</p>
          </div>
        </aside>

        {/* Form */}
        <div className="lg:col-span-3">
          {submitted ? (
            <div className="border border-border p-10 text-center">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-4" />
              <h3 className="text-2xl uppercase tracking-tight mb-2">Message received</h3>
              <p className="text-muted-foreground mb-6">
                Thanks for getting in touch. We'll reply to your email within 24 hours.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-6 py-3 text-xs uppercase tracking-widest border border-foreground hover:bg-foreground hover:text-background transition-colors"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-6 border border-border p-6 md:p-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="name" className="text-xs uppercase tracking-widest">Name *</Label>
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
                  <Label htmlFor="email" className="text-xs uppercase tracking-widest">Email *</Label>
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
                  <Label htmlFor="phone" className="text-xs uppercase tracking-widest">Phone (optional)</Label>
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
                  <Label htmlFor="subject" className="text-xs uppercase tracking-widest">Subject *</Label>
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
                <Label htmlFor="message" className="text-xs uppercase tracking-widest">Message *</Label>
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
                className="w-full md:w-auto px-10 py-4 text-xs uppercase tracking-widest bg-foreground text-background hover:bg-foreground/90 transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Send Message
                  </>
                )}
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