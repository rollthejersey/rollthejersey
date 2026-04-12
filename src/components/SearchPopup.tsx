import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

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
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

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

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[100] bg-foreground/30 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Search container */}
      <div className="fixed inset-x-0 top-0 z-[101] flex justify-center pt-20 px-4 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="w-full max-w-xl">
          {/* Search input */}
          <div className="flex items-center gap-3 bg-background/95 backdrop-blur-sm border border-border shadow-lg px-4 h-12">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 bg-transparent text-sm font-normal text-foreground placeholder:text-muted-foreground outline-none"
            />
            <button onClick={onClose} className="shrink-0 p-1 hover:opacity-70 transition-opacity">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          {/* Results dropdown */}
          {query.trim() && (
            <div className="bg-background border border-t-0 border-border shadow-lg max-h-[360px] overflow-y-auto">
              {loading && (
                <p className="py-8 text-center text-sm text-muted-foreground font-normal">Searching...</p>
              )}
              {!loading && results.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground font-normal">No products found</p>
              )}
              {!loading && results.map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleSelect(product.slug)}
                  className="flex items-center gap-4 w-full px-4 py-3 hover:bg-secondary/60 transition-colors text-left border-b border-border last:border-0"
                >
                  <img
                    src={getImageUrl(product.images)}
                    alt={product.name}
                    className="h-12 w-12 object-cover bg-secondary/30"
                  />
                  <div className="flex-1 min-w-0">
                    {product.brand && (
                      <p className="text-muted-foreground uppercase tracking-widest text-[10px] font-normal">{product.brand}</p>
                    )}
                    <p className="font-medium text-sm truncate">{product.name}</p>
                    <p className="text-sm font-normal text-muted-foreground">৳{product.price.toLocaleString()}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default SearchPopup;
