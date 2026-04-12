import { Truck, Shield, RotateCcw, Headphones } from "lucide-react";

const features = [
  { icon: Truck, label: "Free Shipping", sub: "On orders over ৳3,000" },
  { icon: Shield, label: "100% Authentic", sub: "Guaranteed genuine products" },
  { icon: RotateCcw, label: "Easy Returns", sub: "7-day return policy" },
  { icon: Headphones, label: "24/7 Support", sub: "Always here to help" },
];

const FeatureStrip = () => (
  <section className="py-8 md:py-12 border-y border-border">
    <div className="container mx-auto px-4">
      <div className="flex justify-between gap-3 md:gap-6 overflow-x-auto scrollbar-hide" style={{ WebkitOverflowScrolling: "touch" }}>
        {features.map((f) => (
          <div key={f.label} className="flex flex-col items-center text-center gap-1.5 shrink-0 min-w-0 flex-1">
            <f.icon className="h-4 w-4 md:h-5 md:w-5 text-foreground" strokeWidth={1.5} />
            <span className="uppercase tracking-[0.15em] font-medium text-[clamp(0.5rem,1vw,0.8rem)] whitespace-nowrap">{f.label}</span>
            <span className="text-muted-foreground font-normal text-[clamp(0.45rem,0.9vw,0.8rem)] whitespace-nowrap">{f.sub}</span>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default FeatureStrip;
