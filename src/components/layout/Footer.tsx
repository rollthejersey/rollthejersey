import { Link } from "react-router-dom";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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

const Footer = () => {
  const { data: footerSections } = useSiteConfig("footer_sections");
  const { data: paymentImages } = useSiteConfig("footer_payments");
  const { data: developerCredit } = useSiteConfig("footer_developer_credit");
  const sections = (footerSections as any[]) ?? [];
  const payments = (paymentImages as string[]) ?? [];
  const credit = (developerCredit as { label?: string; name?: string; url?: string; image?: string; imageSize?: number } | null) ?? null;
  const avatarSize = Math.max(16, Math.min(96, Number(credit?.imageSize) || 32));

  const { data: socialLinks = [] } = useQuery({
    queryKey: ["social-links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("social_links").select("*").eq("is_active", true).order("sort_order");
      return data ?? [];
    },
  });

  return (
    <footer className="border-t border-border bg-foreground text-background">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-6">
          {/* Brand + Social */}
          <div className="lg:col-span-2">
            <h3 className="uppercase tracking-widest font-medium mb-3 md:mb-4 text-[clamp(0.8rem,1.5vw,1rem)] text-background">Roll The Jersey</h3>
            <p className="text-background/60 leading-relaxed mb-4 md:mb-6 max-w-sm font-light text-sm">
              Roll with Style, Wear the Jersey! Premium authentic jerseys from around the world. Your one-stop shop for football kits and sportswear.
            </p>
            {socialLinks.length > 0 && (
              <div className="flex gap-3 mb-6">
                {socialLinks.map((link: any) => (
                  <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className="p-2 bg-background/10 hover:bg-background/20 transition-colors">
                    <img src={platformIcons[link.platform] ?? ""} alt={link.platform} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Dynamic Sections — 2 columns on mobile, individual columns on lg */}
          <div className="grid grid-cols-2 gap-8 md:contents">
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
        </div>

        {/* Bottom: Payments + Copyright */}
        <div className="mt-8 pt-6 border-t border-background/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-background/40 font-normal text-base">© 2026 Roll The Jersey. All rights reserved.</p>
          {credit?.name && (
            <p className="text-background/40 font-normal text-base order-last sm:order-none text-center">
              {credit.label || "Developed by"}{" "}
              {credit.url ? (
                <a href={credit.url} target="_blank" rel="noopener noreferrer" className="text-background hover:underline inline-flex items-center gap-2 align-middle">
                  <span>{credit.name}</span>
                  {credit.image && (
                    <img
                      src={credit.image}
                      alt={credit.name}
                      style={{ height: avatarSize, width: avatarSize }}
                      className="rounded-full object-contain bg-background/10 shrink-0"
                      loading="lazy"
                    />
                  )}
                </a>
              ) : (
                <span className="text-background inline-flex items-center gap-2 align-middle">
                  <span>{credit.name}</span>
                  {credit.image && (
                    <img
                      src={credit.image}
                      alt={credit.name}
                      style={{ height: avatarSize, width: avatarSize }}
                      className="rounded-full object-contain bg-background/10 shrink-0"
                      loading="lazy"
                    />
                  )}
                </span>
              )}
            </p>
          )}
          {payments.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-background/40 font-normal mr-2 text-base">We accept:</span>
              {payments.map((url, i) => (
                 <img key={i} src={url} alt={`Payment ${i + 1}`} className="h-8 w-auto object-contain" loading="lazy" />
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
