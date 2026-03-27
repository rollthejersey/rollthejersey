import { useParams, Link } from "react-router-dom";
import { useProduct } from "@/hooks/useProducts";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading } = useProduct(slug!);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const { toast } = useToast();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="aspect-square bg-secondary animate-pulse" />
          <div className="space-y-4">
            <div className="h-6 w-32 bg-secondary animate-pulse" />
            <div className="h-10 w-64 bg-secondary animate-pulse" />
            <div className="h-6 w-24 bg-secondary animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Product not found.</div>;
  }

  const images = (product.images as string[]) ?? [];

  const handleAddToCart = () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to add items to your bag.", variant: "destructive" });
      return;
    }
    addToCart.mutate({ productId: product.id, quantity });
    toast({ title: "Added to bag", description: `${product.name} × ${quantity}` });
  };

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-6 font-normal">
        <Link to="/" className="hover:text-foreground">Home</Link>
        {product.category && (
          <> / <Link to={`/category/${product.category.slug}`} className="hover:text-foreground">{product.category.name}</Link></>
        )}
        {" / "}{product.name}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="aspect-square bg-secondary overflow-hidden">
            <img src={images[selectedImage] ?? "/placeholder.svg"} alt={product.name} className="w-full h-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`w-16 h-16 border-2 overflow-hidden ${i === selectedImage ? "border-foreground" : "border-transparent"}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info Panel */}
        <div className="space-y-6">
          {product.brand && (
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-normal">{product.brand}</p>
          )}
          <h1 className="text-2xl md:text-3xl">{product.name}</h1>
          <div className="flex items-center gap-3">
            <span className="text-xl font-medium">৳{product.price.toLocaleString()}</span>
            {product.compare_price && product.compare_price > product.price && (
              <span className="text-lg text-muted-foreground line-through font-normal">
                ৳{product.compare_price.toLocaleString()}
              </span>
            )}
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-4 font-normal">
            <span className="text-sm uppercase tracking-wide">Quantity</span>
            <div className="flex items-center border border-border">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-2">
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-4 py-2 text-sm min-w-[40px] text-center">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="px-3 py-2">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <Button onClick={handleAddToCart} className="w-full" size="lg" arrow disabled={product.stock <= 0}>
            {product.stock <= 0 ? "Out of Stock" : "Add to Bag"}
          </Button>

          {product.stock > 0 && product.stock <= 5 && (
            <p className="text-xs text-destructive">Only {product.stock} left in stock</p>
          )}

          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="description">
              <AccordionTrigger className="text-sm uppercase tracking-wide">Description</AccordionTrigger>
              <AccordionContent className="text-sm font-light text-muted-foreground leading-relaxed">
                {product.description || "No description available."}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger className="text-sm uppercase tracking-wide">Shipping & Returns</AccordionTrigger>
              <AccordionContent className="text-sm font-light text-muted-foreground leading-relaxed">
                Free shipping on orders over ৳5,000 within Bangladesh. Standard delivery within 3-5 business days.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
