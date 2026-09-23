// Warms the pages a shopper is most likely to open next so route switches
// never wait on a download. Admin code only loads inside the admin area.
const storefront: Array<() => Promise<unknown>> = [
  () => import("@/pages/Shop"),
  () => import("@/pages/Category"),
  () => import("@/pages/ProductDetail"),
  () => import("@/pages/Cart"),
  () => import("@/pages/Checkout"),
];

const admin: Array<() => Promise<unknown>> = [
  () => import("@/pages/admin/Dashboard"),
  () => import("@/pages/admin/Products"),
  () => import("@/pages/admin/ProductEdit"),
  () => import("@/pages/admin/Orders"),
];

// Load sequentially with small gaps so prefetching never competes with
// the visible page's own requests.
const drain = async (list: Array<() => Promise<unknown>>) => {
  for (const load of list) {
    try {
      await load();
    } catch {
      /* offline / chunk hiccup — real navigation will retry */
    }
    await new Promise((r) => setTimeout(r, 60));
  }
};

let started = false;

export const prefetchAllRoutes = () => {
  if (started || typeof window === "undefined") return;
  started = true;

  const isAdmin = window.location.pathname.startsWith("/rtj-admin");
  const run = () => drain(isAdmin ? admin : storefront);

  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => void })
    .requestIdleCallback;
  if (ric) ric(run);
  else setTimeout(run, 1200);
};
