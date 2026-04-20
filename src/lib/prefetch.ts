// Maps URL path patterns to their lazy chunk import functions.
// Triggering these on hover/touchstart warms the network so the
// real navigation feels instant (<600ms perceived).
const loaders: Array<{ test: (path: string) => boolean; load: () => Promise<unknown> }> = [
  { test: (p) => p.startsWith("/product/"), load: () => import("@/pages/ProductDetail") },
  { test: (p) => p.startsWith("/category/"), load: () => import("@/pages/Category") },
  { test: (p) => p.startsWith("/league/"), load: () => import("@/pages/League") },
  { test: (p) => p === "/shop" || p.startsWith("/shop"), load: () => import("@/pages/Shop") },
  { test: (p) => p === "/cart", load: () => import("@/pages/Cart") },
  { test: (p) => p === "/checkout", load: () => import("@/pages/Checkout") },
  { test: (p) => p === "/auth", load: () => import("@/pages/Auth") },
  { test: (p) => p.startsWith("/account/profile"), load: () => import("@/pages/account/Profile") },
  { test: (p) => p.startsWith("/account/orders"), load: () => import("@/pages/account/Orders") },
  { test: (p) => p.startsWith("/account/wishlist"), load: () => import("@/pages/account/Wishlist") },
  { test: (p) => p.startsWith("/account/addresses"), load: () => import("@/pages/account/Addresses") },
  { test: (p) => p.startsWith("/pages/"), load: () => import("@/pages/StaticPage") },
];

const seen = new Set<string>();

export const prefetchRoute = (path: string) => {
  if (!path || seen.has(path)) return;
  const match = loaders.find((l) => l.test(path));
  if (!match) return;
  seen.add(path);
  // Fire-and-forget; ignore errors (network hiccup will retry on real nav)
  match.load().catch(() => seen.delete(path));
};
