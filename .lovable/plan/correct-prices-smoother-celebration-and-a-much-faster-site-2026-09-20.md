# Correct prices, smoother celebration, and a much faster site

Three fixes: bag prices that match the real order, a reliable GOAL celebration, and caching so the site opens instantly (even offline).

## 1. Prices that match the real order

Today the bag, the slide-out bag, and the checkout summary all use the product's base price. When a size has its own price, the server charges that instead — so what you see before ordering can be wrong.

Changes:
- Load the chosen size's price alongside each bag item and use it everywhere a price is shown: slide-out bag, bag page, checkout summary, item totals, subtotal, and the "Place order" amount.
- Show the size name next to each item in the bag and checkout so it's clear which option is priced.
- Use the same corrected prices in the confirmation email items list, and show the server's returned subtotal/delivery/total in the email so the receipt can never disagree with the order.
- Delivery stays 80 inside Dhaka / 150 elsewhere, matching the server rule exactly.

## 2. WhatsApp and bag buttons

Fix all four problems you reported:
- Accidental triggers: raise the movement and speed thresholds, so a tap or a slow drag never launches the celebration.
- Unreliable triggers: judge the throw on the last few movements before release rather than a single sample, so a genuine flick always counts.
- Disappearing buttons: the buttons always come back to their default spot after the celebration, with a hard safety timer so they can never stay hidden, even if the animation is interrupted or you switch pages mid-throw.
- Jank: cut the confetti count on phones, use only transform/opacity (GPU) animations, keep the animation off the main render loop, and skip it entirely for visitors who prefer reduced motion.

## 3. Lightning fast, loads from cache on refresh

- Add a service worker (offline-capable): app code, fonts, and images are stored on the device, so refreshes and page switches paint instantly and work with no connection. New versions are picked up quietly in the background, with a small "update available" refresh prompt.
- Move the saved data cache off localStorage into IndexedDB. localStorage is small (~5 MB) and writing to it blocks the page; a large landing page can silently overflow it, which is why everything reloads from scratch today.
- Cache images through the service worker so product photos never re-download.
- Remove the forced half-second loading overlay on page switches, and skip the overlay altogether when the next page is already cached.
- Load the animated loader only when it is actually needed, instead of on every visit.
- Trim the blanket prefetch of every page: preload the pages most likely next (shop, category, product, bag, checkout) and leave the admin pages to load only inside admin.
- Fix the React warning coming from the league popup on the home page.

## Technical notes

- `useCart` gains a `variant:product_variants(id, name, price)` join; `cartTotal` and all per-line prices use `variant?.price ?? product.price`. Touches `useCart.ts`, `CartDrawer.tsx`, `Cart.tsx`, `Checkout.tsx`.
- `FloatingButtons.tsx`: velocity from a short sample ring buffer, throw threshold raised, `hidden` reset via a guaranteed timeout + cleanup on unmount, confetti count responsive, `prefers-reduced-motion` respected.
- Service worker via `vite-plugin-pwa` (`registerType: autoUpdate`): precache the build, runtime `CacheFirst` for Supabase storage images and fonts, `NetworkFirst` for `index.html`.
- Swap `createSyncStoragePersister` for an IndexedDB persister (`idb-keyval`) in `App.tsx`; keep 24h `maxAge` and add a `buster` tied to the build.
- `prefetchAll.ts` reduced to the storefront hot set; admin list loads only when the path starts with `/rtj-admin`.
- `LeagueCategories.tsx`: the ref warning comes from a function component used as a Radix Dialog trigger — wrap with `asChild` on a DOM element.
