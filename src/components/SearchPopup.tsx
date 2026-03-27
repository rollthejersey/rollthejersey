import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  price: number;
  images: any;
  brand: string | null;
}

interface SearchPopupProps {
  open: boolean;
  onClose: () => void;
}

const SearchPopup = ({ open, onClose }: SearchPopupProps) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      const { data } = await supabase
        .from("products")
        .select("id, name, slug, price, images, brand")
        .eq("is_active", true)
        .ilike("name", `%${query.trim()}%`)
        .limit(8);
      setResults((data as SearchResult[]) ?? []);
      setLoading(false);
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const handleSelect = (slug: string) => {
    onClose();
    navigate(`/product/${slug}`);
  };

  const getImageUrl = (images: any): string => {
    if (Array.isArray(images) && images.length > 0) return images[0];
    return "/placeholder.svg";
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">
        <div className="flex items-center border-b border-border px-4">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            className="border-0 focus-visible:ring-0 text-base font-normal"
          />
          {query && (
            <button onClick={() => setQuery("")} className="p-1">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {query.trim() && (
          <div className="max-h-[400px] overflow-y-auto">
            {loading && (
              <p className="p-6 text-center text-sm text-muted-foreground font-normal">Searching...</p>
            )}
            {!loading && results.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground font-normal">No products found</p>
            )}
            {!loading && results.map((product) => (
              <button
                key={product.id}
                onClick={() => handleSelect(product.slug)}
                className="flex items-center gap-4 w-full p-4 hover:bg-secondary/50 transition-colors text-left border-b border-border last:border-0"
              >
                <img
                  src={getImageUrl(product.images)}
                  alt={product.name}
                  className="h-14 w-14 object-cover bg-secondary/30"
                />
                <div className="flex-1 min-w-0">
                  {product.brand && (
                    <p className="text-muted-foreground uppercase tracking-wide text-xs font-normal">{product.brand}</p>
                  )}
                  <p className="font-medium text-sm truncate">{product.name}</p>
                  <p className="text-sm font-normal">৳{product.price.toLocaleString()}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SearchPopup;
