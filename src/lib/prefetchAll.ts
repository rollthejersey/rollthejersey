// Warms every lazily-loaded page chunk so switching routes never
// downloads code on demand — the whole app lives in the browser cache
// after the first visit.
const storefront: Array<() => Promise<unknown>> = [
  () => import("@/pages/Shop"),
  () => import("@/pages/Category"),
  () => import("@/pages/League"),
  () => import("@/pages/ProductDetail"),
  () => import("@/pages/Cart"),
  () => import("@/pages/Checkout"),
  () => import("@/pages/StaticPage"),
  () => import("@/pages/FAQ"),
  () => import("@/pages/Contact"),
  () => import("@/pages/BlogIndex"),
  () => import("@/pages/BlogPost"),
  () => import("@/pages/Auth"),
  () => import("@/pages/ResetPassword"),
  () => import("@/pages/account/Profile"),
  () => import("@/pages/account/Orders"),
  () => import("@/pages/account/Wishlist"),
  () => import("@/pages/account/Addresses"),
];

const admin: Array<() => Promise<unknown>> = [
  () => import("@/pages/admin/Dashboard"),
  () => import("@/pages/admin/Products"),
  () => import("@/pages/admin/ProductEdit"),
  () => import("@/pages/admin/Orders"),
  () => import("@/pages/admin/Categories"),
  () => import("@/pages/admin/Customers"),
  () => import("@/pages/admin/Brands"),
  () => import("@/pages/admin/Leagues"),
  () => import("@/pages/admin/Teams"),
  () => import("@/pages/admin/Countries"),
  () => import("@/pages/admin/Reviews"),
  () => import("@/pages/admin/Blog"),
  () => import("@/pages/admin/Coupons"),
  () => import("@/pages/admin/LandingPage"),
  () => import("@/pages/admin/NavigationAdmin"),
  () => import("@/pages/admin/FooterAdmin"),
  () => import("@/pages/admin/PagesAdmin"),
  () => import("@/pages/admin/Media"),
  () => import("@/pages/admin/FiltersAdmin"),
  () => import("@/pages/admin/BotAdmin"),
  () => import("@/pages/admin/Notices"),
  () => import("@/pages/admin/SocialLinksAdmin"),
  () => import("@/pages/admin/SEOAdmin"),
  () => import("@/pages/admin/FAQAdmin"),
  () => import("@/pages/admin/EmailsInbox"),
  () => import("@/pages/admin/ContactPageAdmin"),
  () => import("@/pages/admin/AdminInfo"),
  () => import("@/pages/admin/FixturesAdmin"),
  () => import("@/pages/admin/PaymentMethodsAdmin"),
  () => import("@/pages/admin/ImageOptimization"),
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
  const run = () => drain(isAdmin ? [...admin, ...storefront] : [...storefront, ...admin]);

  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => void })
    .requestIdleCallback;
  if (ric) ric(run);
  else setTimeout(run, 1200);
};
