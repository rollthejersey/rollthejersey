import { Link } from "react-router-dom";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const fallbackSections = [
  { title: "Shop", links: [{ label: "Football", url: "/category/football" }, { label: "Cricket", url: "/category/cricket" }, { label: "Basketball", url: "/category/basketball" }, { label: "Retro", url: "/category/retro" }] },
  { title: "Account", links: [{ label: "Sign In", url: "/auth" }, { label: "Orders", url: "/account/orders" }, { label: "Wishlist", url: "/account/wishlist" }] },
  { title: "Info", links: [{ label: "Shipping & Returns", url: "/pages/shipping" }, { label: "Contact Us", url: "/pages/contact" }, { label: "Size Guide", url: "/pages/size-guide" }] },
];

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

const paymentMethods = [
  { name: "bKash", icon: "https://cdn.simpleicons.org/bkash/E2136E" },
  { name: "Nagad", icon: "https://cdn.simpleicons.org/nagad/F6921E" },
  { name: "Visa", icon: "https://cdn.simpleicons.org/visa/1A1F71" },
  { name: "Mastercard", icon: "https://cdn.simpleicons.org/mastercard/EB001B" },
];

const Footer = () => {
  const { data: footerSections } = useSiteConfig("footer_sections");
  const sections = (footerSections as any[]) ?? fallbackSections;
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const { data: socialLinks = [] } = useQuery({
    queryKey: ["social-links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("social_links").select("*").eq("is_active", true).order("sort_order");
      return data ?? [];
    },
  });

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast({ title: "Subscribed!", description: "You'll receive our latest updates." });
    setEmail("");
  };

  return (
    <footer className="border-t border-border bg-foreground text-background">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-6">
          {/* Brand + Social */}
          <div className="lg:col-span-2">
            <h3 className="uppercase tracking-widest font-medium mb-3 md:mb-4 text-[clamp(0.8rem,1.5vw,1rem)] text-background">Roll The Jersey</h3>
            <p className="text-background/60 leading-relaxed mb-4 md:mb-6 max-w-sm text-[clamp(0.75rem,1.3vw,1rem)] font-light">
              Roll with Style, Wear the Jersey! Premium authentic jerseys from around the world. Your one-stop shop for football kits and sportswear.
            </p>
            {socialLinks.length > 0 && (
              <div className="flex gap-3 mb-6">
                {socialLinks.map((link: any) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-background/10 hover:bg-background/20 transition-colors"
                  >
                    <img src={platformIcons[link.platform] ?? ""} alt={link.platform} className="h-4 w-4 brightness-0 invert" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Nav Sections */}
          {sections.map((section: any, i: number) => (
            <div key={i}>
              <h4 className="uppercase tracking-widest font-medium mb-4 text-sm text-background">{section.title}</h4>
              <nav className="flex flex-col gap-2">
                {(section.links ?? []).map((link: any, li: number) => (
                  <Link key={li} to={link.url} className="text-background/60 hover:text-background transition-colors font-normal text-sm">
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* Newsletter in Footer */}
        <div className="mt-10 pt-8 border-t border-background/10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h4 className="text-sm uppercase tracking-widest font-medium text-background mb-1">Newsletter</h4>
              <p className="text-background/50 font-normal text-base">Subscribe for exclusive deals and new arrivals</p>
            </div>
            <form onSubmit={handleSubscribe} className="flex gap-2 w-full md:w-auto">
              <Input
                type="email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background/10 border-background/20 text-background placeholder:text-background/40 w-full md:w-64"
                required
              />
              <Button type="submit" className="bg-background text-foreground hover:bg-background/90 whitespace-nowrap">
                Subscribe
              </Button>
            </form>
          </div>
        </div>

        {/* Bottom: Payments + Copyright */}
        <div className="mt-8 pt-6 border-t border-background/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-background/40 font-normal text-sm">© 2026 Roll The Jersey. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <span className="text-background/40 font-normal mr-2 text-sm">We accept:</span>
            {paymentMethods.map((pm) => (
              <div key={pm.name} className="p-1.5 bg-background/10 rounded-sm" title={pm.name}>
                <img src={pm.icon} alt={pm.name} className="h-4 w-auto brightness-0 invert" loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
