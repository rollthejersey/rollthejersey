import { Link } from "react-router-dom";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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

const Footer = () => {
  const { data: footerSections } = useSiteConfig("footer_sections");
  const sections = (footerSections as any[]) ?? fallbackSections;

  const { data: socialLinks = [] } = useQuery({
    queryKey: ["social-links"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("social_links").select("*").eq("is_active", true).order("sort_order");
      return data ?? [];
    },
  });

  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="uppercase tracking-widest font-medium mb-4 text-base">Roll The Jersey</h3>
            <p className="text-muted-foreground leading-relaxed font-normal text-base">
              Roll with Style, Wear the Jersey! Premium authentic jerseys from around the world.
            </p>
            {socialLinks.length > 0 && (
              <div className="flex gap-3 mt-4">
                {socialLinks.map((link: any) => (
                  <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className="hover:opacity-70 transition-opacity">
                    <img src={platformIcons[link.platform] ?? ""} alt={link.platform} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
          </div>
          {sections.map((section: any, i: number) => (
            <div key={i}>
              <h4 className="uppercase tracking-widest font-medium mb-4 text-base">{section.title}</h4>
              <nav className="flex flex-col gap-2">
                {(section.links ?? []).map((link: any, li: number) => (
                  <Link key={li} to={link.url} className="text-muted-foreground hover:text-foreground transition-colors font-normal text-base">
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>
        <div className="mt-12 pt-8 border-t border-border text-center">
          <p className="text-muted-foreground font-normal text-sm">© 2026 Roll The Jersey. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
