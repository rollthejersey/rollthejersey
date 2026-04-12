import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

const NewsletterSection = () => {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast({ title: "Subscribed!", description: "You'll receive our latest updates." });
    setEmail("");
  };

  return (
    <section className="py-16 md:py-20 bg-secondary">
      <div className="container mx-auto px-4 text-center">
        <p className="uppercase tracking-[0.3em] text-muted-foreground mb-2 font-normal text-[clamp(0.65rem,1vw,0.85rem)]">Stay Updated</p>
        <h2 className="mb-3 text-[clamp(1.25rem,3vw,2.25rem)]">Subscribe to Our Newsletter</h2>
        <p className="text-muted-foreground font-normal max-w-md mx-auto mb-8 text-[clamp(0.8rem,1.5vw,1rem)]">
          Get the latest drops, exclusive offers, and more delivered straight to your inbox.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <Input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1"
            required
          />
          <Button type="submit" arrow>Subscribe</Button>
        </form>
      </div>
    </section>
  );
};

export default NewsletterSection;
