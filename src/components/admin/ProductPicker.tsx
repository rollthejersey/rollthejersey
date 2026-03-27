import { useState } from "react";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, X } from "lucide-react";

interface ProductPickerProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  label?: string;
}

const ProductPicker = ({ selectedIds, onChange, label = "Products" }: ProductPickerProps) => {
  const { data: products = [] } = useProducts();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const selected = products.filter((p) => selectedIds.includes(p.id));

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((i) => i !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const remove = (id: string) => onChange(selectedIds.filter((i) => i !== id));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{label}</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="h-3 w-3 mr-1" />Select Products
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Select Products</DialogTitle>
            </DialogHeader>
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex-1 overflow-y-auto space-y-1 min-h-0 max-h-[50vh]">
              {filtered.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-3 p-2 hover:bg-secondary cursor-pointer"
                >
                  <Checkbox
                    checked={selectedIds.includes(p.id)}
                    onCheckedChange={() => toggle(p.id)}
                  />
                  <img
                    src={(p.images?.[0] as string) ?? "/placeholder.svg"}
                    alt={p.name}
                    className="h-8 w-8 object-cover bg-secondary"
                  />
                  <span className="text-sm font-normal flex-1 truncate">{p.name}</span>
                  <span className="text-xs text-muted-foreground">৳{p.price}</span>
                </label>
              ))}
              {filtered.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No products found</p>
              )}
            </div>
            <Button onClick={() => setOpen(false)} className="mt-2">Done ({selectedIds.length} selected)</Button>
          </DialogContent>
        </Dialog>
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 bg-secondary px-2 py-1 text-xs"
            >
              <img
                src={(p.images?.[0] as string) ?? "/placeholder.svg"}
                alt={p.name}
                className="h-5 w-5 object-cover"
              />
              <span className="truncate max-w-[120px]">{p.name}</span>
              <button onClick={() => remove(p.id)} className="hover:text-destructive" aria-label="Remove">
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      {selected.length === 0 && (
        <p className="text-xs text-muted-foreground">No products selected</p>
      )}
    </div>
  );
};

export default ProductPicker;
