import { Truck, Shield, RotateCcw, Headphones } from "lucide-react";

const features = [
  { icon: Truck, label: "Free Shipping", sub: "On orders over ৳3,000" },
  { icon: Shield, label: "100% Authentic", sub: "Guaranteed genuine products" },
  { icon: RotateCcw, label: "Easy Returns", sub: "7-day return policy" },
  { icon: Headphones, label: "24/7 Support", sub: "Always here to help" },
];

const FeatureStrip = () => (
  <section className="py-10 md:py-14 border-y border-border">
    <div className="container mx-auto px-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
        {features.map((f) => (
          <div key={f.label} className="flex flex-col items-center text-center gap-2">
            <f.icon className="h-5 w-5 text-foreground text-base" strokeWidth={1.5} />
            <span className="uppercase tracking-[0.2em] font-medium text-[clamp(0.65rem,1.2vw,0.875rem)]">{f.label}</span>
            <span className="text-muted-foreground font-normal text-[clamp(0.7rem,1.2vw,1rem)]">{f.sub}</span>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default FeatureStrip;
