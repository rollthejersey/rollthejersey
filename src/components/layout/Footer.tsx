import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-border bg-background">
    <div className="container mx-auto px-4 py-16">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <h3 className="uppercase tracking-widest text-sm font-medium mb-4">Roll The Jersey</h3>
          <p className="text-sm font-light text-muted-foreground leading-relaxed">
            Roll with Style, Wear the Jersey! Premium authentic jerseys from around the world.
          </p>
        </div>
        <div>
          <h4 className="uppercase tracking-widest text-xs font-medium mb-4">Shop</h4>
          <nav className="flex flex-col gap-2">
            <Link to="/category/football" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Football</Link>
            <Link to="/category/cricket" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Cricket</Link>
            <Link to="/category/basketball" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Basketball</Link>
            <Link to="/category/retro" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Retro</Link>
          </nav>
        </div>
        <div>
          <h4 className="uppercase tracking-widest text-xs font-medium mb-4">Account</h4>
          <nav className="flex flex-col gap-2">
            <Link to="/auth" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Sign In</Link>
            <Link to="/account/orders" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Orders</Link>
            <Link to="/account/wishlist" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">Wishlist</Link>
          </nav>
        </div>
        <div>
          <h4 className="uppercase tracking-widest text-xs font-medium mb-4">Info</h4>
          <nav className="flex flex-col gap-2">
            <span className="text-sm font-light text-muted-foreground">Shipping & Returns</span>
            <span className="text-sm font-light text-muted-foreground">Contact Us</span>
            <span className="text-sm font-light text-muted-foreground">Size Guide</span>
          </nav>
        </div>
      </div>
      <div className="mt-12 pt-8 border-t border-border text-center">
        <p className="text-xs text-muted-foreground font-light">© 2026 Roll The Jersey. All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
