import { Link } from "react-router-dom";
import { useSiteConfig } from "@/hooks/useSiteConfig";

const fallbackSections = [
  { title: "Shop", links: [{ label: "Football", url: "/category/football" }, { label: "Cricket", url: "/category/cricket" }, { label: "Basketball", url: "/category/basketball" }, { label: "Retro", url: "/category/retro" }] },
  { title: "Account", links: [{ label: "Sign In", url: "/auth" }, { label: "Orders", url: "/account/orders" }, { label: "Wishlist", url: "/account/wishlist" }] },
  { title: "Info", links: [{ label: "Shipping & Returns", url: "/pages/shipping" }, { label: "Contact Us", url: "/pages/contact" }, { label: "Size Guide", url: "/pages/size-guide" }] },
];

const Footer = () => {
  const { data: footerSections } = useSiteConfig("footer_sections");
  const sections = (footerSections as any[]) ?? fallbackSections;

  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="uppercase tracking-widest font-medium mb-4 text-base">Roll The Jersey</h3>
            <p className="text-muted-foreground leading-relaxed font-normal text-base">
              Roll with Style, Wear the Jersey! Premium authentic jerseys from around the world.
            </p>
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
