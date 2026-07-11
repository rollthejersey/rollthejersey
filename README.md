# Roll The Jersey

> Premium sports jerseys e-commerce store based in Bangladesh — authentic football, cricket, basketball, and retro kits.
> Live site: https://rollthejersey.com

---

## What is this project?

Roll The Jersey is a full-featured online sports-jersey store built with modern React tooling. It supports a public storefront, customer accounts, a shopping cart, checkout, order tracking, and a complete admin dashboard for managing products, categories, orders, content, SEO, and marketing.

The project was built and iterated inside the **Lovable** platform, with the codebase generated as a **Vite + React + TypeScript + Tailwind CSS + shadcn/ui** application and backed by **Supabase** for the database, auth, storage, and serverless edge functions.

---

## Tech Stack

### Frontend

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Build tool | **Vite 5** | Fast dev server and optimized production builds |
| Framework | **React 18** | UI component library |
| Language | **TypeScript 5** | Type-safe components and hooks |
| Routing | **React Router v6** | SPA routing with lazy-loaded routes |
| Styling | **Tailwind CSS v3** | Utility-first responsive styling |
| Components | **shadcn/ui** + **Radix UI** | Accessible, themeable UI primitives |
| State / Data | **TanStack Query v5** | Server-state caching, mutations, and synchronization |
| Forms | **React Hook Form** + **Zod** | Validated forms and schemas |
| Animations | **Lottie** (dotlottie-react), CSS keyframes | Hero transitions, floating-button goal celebration |
| Carousel | **Embla Carousel** | Product and image carousels |
| Charts | **Recharts** | Admin charts and analytics |
| Icons | **Lucide React** | Consistent iconography |
| Testing | **Vitest** + **Playwright** + **Testing Library** | Unit and end-to-end tests |

### Backend & Infrastructure

| Service | Technology | Purpose |
|---------|-----------|---------|
| Database / Auth / Storage | **Supabase** | PostgreSQL database, Row-Level Security, user auth, file storage |
| Serverless functions | **Supabase Edge Functions** (Deno/TypeScript) | Emails, password reset, sitemap generation, Telegram order notifications, inbound email |
| Image storage | **Supabase Storage** (`media` bucket) | WebP product/hero/admin images with 1-year cache headers |
| Auth providers | **Supabase Auth** | Email/password + Google OAuth |
| Payments | Cash on delivery (COD), bKash, Nagad, card (configured via admin payment methods) |
| Notifications | Telegram bot alerts on new orders |
| Hosting | **Lovable Cloud / Vercel** | Static SPA deployment from the `dist/` folder |

---

## Project Structure

```
├── index.html                  # HTML shell, SEO meta tags, JSON-LD, canonical redirects
├── public/                     # Static assets (sitemaps, robots.txt, llms.txt, images)
├── src/
│   ├── App.tsx                 # Root app with routes and providers
│   ├── main.tsx                # React entry point
│   ├── index.css               # Tailwind imports + CSS variables + custom animations
│   ├── components/             # Reusable UI components
│   │   ├── layout/             # Navbar, Footer, MainLayout, AdminLayout, CartDrawer, etc.
│   │   ├── landing/            # Homepage sections (HeroBanner, ProductSection, MatchTimer, etc.)
│   │   ├── admin/              # Admin-specific helpers (ImageUpload, ProductPicker, etc.)
│   │   └── auth/               # ProtectedRoute, AdminRoute
│   ├── pages/                  # Route-level pages
│   │   ├── account/            # Customer account pages (Orders, Profile, Wishlist, Addresses)
│   │   ├── admin/              # Admin CMS pages (Products, Orders, Landing, SEO, etc.)
│   │   └── ...                 # Public pages (Shop, ProductDetail, Cart, Checkout, Blog, FAQ)
│   ├── hooks/                  # TanStack Query hooks and custom React hooks
│   ├── contexts/               # AuthContext, etc.
│   ├── lib/                    # Utility functions (image transforms, nav icons, profanity filter)
│   └── integrations/supabase/  # Auto-generated Supabase client + types
├── supabase/
│   ├── functions/              # Edge functions (send-email, notify-order, sitemap, etc.)
│   └── config.toml             # Edge function configuration
├── tailwind.config.ts          # Tailwind theme extensions
├── vite.config.ts              # Vite plugins and aliases
└── package.json                # Dependencies and scripts
```

---

## Key Features

### Public Storefront

- **Dynamic landing page** — admins can reorder, toggle, and configure homepage sections (hero, categories, match timer, brand marquee, leagues, promos, custom product sections, newsletter, CTA, etc.).
- **Shop catalog** — grid/list layouts, multi-select filters (brand, team, league, size, price), sorting, pagination, and real-time search popup.
- **Product detail page** — variant-aware image switching, 5× image magnifier, quick-view modal, related products, reviews, and WhatsApp "Ask a question" with product reference.
- **Cart & checkout** — slide-out cart drawer, two-column checkout, searchable Bangladesh district selector, order summary, and server-side price validation.
- **Customer accounts** — order history, saved addresses, profile, and wishlist.
- **Floating buttons** — draggable WhatsApp and cart buttons with a football "GOAL!" celebration animation on throw.
- **Match timer** — featured fixture countdown on the homepage (managed in Admin → Fixtures).

### Admin Dashboard

- **Product management** — add/edit products, variants, images (with free-ratio cropper), pricing, stock, categories.
- **Category / Brand / Team / League / Filter management** — nested categories and manual reordering.
- **Landing page builder** — drag-and-drop-style section ordering and per-section configuration.
- **Orders** — view, update status, and trigger Telegram notifications.
- **Customers & Users** — manage accounts and roles.
- **SEO admin** — per-page titles, descriptions, keywords, canonical URLs, Open Graph images, and sitemap generation.
- **Media library** — upload images with automatic WebP compression and 1-year CDN caching.
- **Storage usage card** — shows Supabase storage consumption vs the free-tier limit.
- **Blog, FAQ, Pages, Notices, Coupons, Reviews, Emails, Social Links, Footer, Navigation** — full CMS coverage.

### SEO & Performance

- JSON-LD structured data (Organization, WebSite, Store, Product, ItemList, BreadcrumbList).
- Auto-generated XML sitemaps via Supabase Edge Function.
- Canonical URLs, Open Graph, Twitter Cards, and robots.txt.
- Google Search Console connector + verification meta tag.
- Image optimization pipeline: resize to max 1600px, re-encode to WebP, cap file size, preserve transparency.
- Lazy loading for below-the-fold images.

---

## How It Was Built

1. **Scaffolded** with Lovable's Vite + React + TypeScript + Tailwind CSS + shadcn/ui starter.
2. **Database designed** in Supabase using PostgreSQL tables with Row-Level Security (RLS), relationships, and RPC functions for secure operations (e.g., order creation, role checks).
3. **Auth implemented** with Supabase Auth (email/password + Google OAuth) and protected routes via React context.
4. **Storefront pages** were built as reusable sections driven by `site_config` / `landing_config` rows so the homepage and navigation can be edited from the admin panel.
5. **Admin dashboard** was built as a separate layout with CRUD pages for every entity, image uploads, drag-to-reorder lists, and live previews.
6. **Edge functions** were added for server-side tasks that need secrets or external APIs (Resend email, Telegram, sitemap, password reset, etc.).
7. **Performance & SEO** were improved iteratively: image compression, cache headers, explicit image dimensions, sitemap edge function, JSON-LD, Search Console integration.
8. **Tests** were wired up with Vitest and Playwright for component and end-to-end coverage.

---

## Available Scripts

```bash
# Start the local dev server
npm run dev

# Build for production
npm run build

# Preview the production build locally
npm run preview

# Run linting
npm run lint

# Run unit tests
npm run test

# Run unit tests in watch mode
npm run test:watch
```

---

## Environment Variables

The project uses Supabase credentials. The publishable key is safe to ship with the frontend; service-role keys and SMTP/API secrets live only in Supabase Edge Function secrets or Supabase Vault, never in the client bundle.

Required for local development (if you fork the project):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Edge functions may need additional secrets set via the Supabase CLI/dashboard (e.g., `RESEND_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).

---

## Deployment

The site is deployed as a static SPA:

1. `npm run build` produces the `dist/` folder.
2. `dist/` is uploaded/hosted by Lovable Cloud (or any static host such as Vercel / Netlify / cPanel).
3. For cPanel or other Apache/Nginx hosts, add an `.htaccess` or equivalent rewrite rule so SPA routes like `/shop` or `/product/...` serve `index.html`.

Example `.htaccess`:

```apache
RewriteEngine On
RewriteBase /
RewriteRule ^index\.html$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]
```

---

## Notes

- Currency is **BDT (৳)** and the target market is **Bangladesh**.
- Accounts are required for checkout.
- All new image uploads are stored as **WebP** for smaller file sizes and faster loading.
- The design system uses a **pure white background**, **sharp edges** (`rounded-none`), and the **Viga** font family with uppercase, tracking-widest labels.
- Out-of-stock products are shown with a low-opacity secondary-color overlay and "N/A" pricing.

---

## Credits

Built and maintained by the Roll The Jersey team with the Lovable platform.
Developer credit and social links are configurable from **Admin → Footer**.
