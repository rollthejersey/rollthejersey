import { Link } from "react-router-dom";
import { ShoppingBag, HelpCircle, Mail, BookOpen, Info } from "lucide-react";

const LINKS = [
  { to: "/shop", label: "Shop", desc: "Browse all jerseys", Icon: ShoppingBag },
  { to: "/blog", label: "Blog", desc: "News & guides", Icon: BookOpen },
  { to: "/pages/about", label: "About", desc: "Our story", Icon: Info },
  { to: "/faq", label: "FAQ", desc: "Common questions", Icon: HelpCircle },
  { to: "/contact", label: "Contact", desc: "Get in touch", Icon: Mail },
];

const SiteLinks = () => (
  <section className="container mx-auto px-4 py-12 md:py-16">
    <h2 className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6 text-center">
      Explore Roll The Jersey
    </h2>
    <nav aria-label="Site sections">
      <ul className="grid grid-cols-2 md:grid-cols-5 gap-px bg-border">
        {LINKS.map(({ to, label, desc, Icon }) => (
          <li key={to} className="bg-background">
            <Link
              to={to}
              className="group flex flex-col items-center justify-center text-center gap-2 px-4 py-8 transition-colors duration-300 hover:bg-secondary"
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-sm uppercase tracking-widest">{label}</span>
              <span className="text-[11px] text-muted-foreground tracking-wide">{desc}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  </section>
);

export default SiteLinks;