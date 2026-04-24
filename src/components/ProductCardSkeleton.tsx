const ProductCardSkeleton = () => (
  <div className="flex flex-col gap-3 will-animate" aria-hidden="true">
    <div className="aspect-square w-full bg-secondary animate-pulse" />
    <div className="h-3 w-1/3 bg-secondary animate-pulse" />
    <div className="h-4 w-3/4 bg-secondary animate-pulse" />
    <div className="h-4 w-1/4 bg-secondary animate-pulse" />
  </div>
);

export default ProductCardSkeleton;