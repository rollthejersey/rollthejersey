

# Roll The Jersey — Full Build Plan

## Overview

Build the complete "Roll The Jersey" e-commerce storefront with Supabase backend, authentication, and all customer-facing + admin pages in one pass. Monochrome design system, DM Sans typography, BDT pricing.

---

## Phase 1: Foundation

### 1A. Design System Setup
- **`index.css`**: Replace all CSS variables with the monochrome HSL palette (light + dark mode). Add DM Sans import. Set base font-weight 300, responsive font sizes via media queries.
- **`tailwind.config.ts`**: Add custom font-family `dm-sans`. Add animation keyframes for fade-in, slide-in-right, slide-in-left.
- **`index.html`**: Add Google Fonts preconnect + DM Sans link.
- **`button.tsx`**: Override primary variant to `rounded-none`, uppercase, `tracking-widest`, add arrow icon support.

### 1B. Database Schema (Single Migration)
Create all tables in one migration:

```text
Tables:
├── profiles (id, user_id FK auth.users, full_name, phone, avatar_url, created_at)
├── addresses (id, user_id, label, line1, line2, city, postal_code, country, is_default)
├── categories (id, name, slug, description, image_url, parent_id self-ref)
├── products (id, name, slug, description, category_id FK, brand, price, compare_price, stock, is_active, images jsonb[], created_at)
├── product_variants (id, product_id FK, name, sku, price, stock, options jsonb)
├── wishlists (id, user_id FK, product_id FK, unique(user_id, product_id))
├── orders (id, user_id FK, status enum, total, shipping_address jsonb, created_at)
├── order_items (id, order_id FK, product_id FK, variant_id FK nullable, quantity, unit_price)
├── cart_items (id, user_id FK, product_id FK, variant_id FK nullable, quantity)
└── user_roles (id, user_id FK, role enum('admin','moderator','user'))
```

RLS policies on all tables. Security definer `has_role()` function for admin checks. Trigger to auto-create profile on signup.

### 1C. Seed Data
Insert sample categories (Football, Cricket, Basketball, Retro) and ~12 sample products with placeholder images and BDT prices.

---

## Phase 2: Auth & Layout

### 2A. Auth Pages
- **`/auth`** — Login/signup form (email + password). Minimal design, centered card.
- **`/reset-password`** — Password reset page for recovery flow.
- **`AuthProvider`** context wrapping the app with session state, `onAuthStateChange` listener.
- **`ProtectedRoute`** component for guarded routes.

### 2B. Shared Layout Components
- **`Navbar`** — Sticky top, white bg, z-50. Desktop: Logo left, category links center, Search/Account/Wishlist(heart)/Cart icons right. Mobile: hamburger left, logo center, cart right.
- **`MobileMenu`** — Slide-in drawer from left (Sheet component).
- **`CartDrawer`** — Slide-in from right showing cart items, subtotal, checkout CTA.
- **`AnnouncementBar`** — Black full-width bar above nav for status messages.
- **`Footer`** — Multi-column links, brand info, copyright.
- **`MainLayout`** — Wraps all storefront pages with Navbar + Footer.

---

## Phase 3: Customer Pages

### 3A. Home Page (`/`)
- Hero section: Full-width image with overlay text + CTA button
- Product carousel: Horizontal scroll of featured products
- 50/50 split section: Image left, editorial text right
- 1/3-2/3 editorial block
- Full-width CTA banner

### 3B. Category Page (`/category/:slug`)
- Breadcrumbs + category header
- Filter/sort bar (by price, newest)
- Product grid: 2 cols mobile, 3 tablet, 4 desktop
- Product cards: image, brand (muted xs), name, price + compare-at-price, hover scale

### 3C. Product Detail Page (`/product/:slug`)
- Image gallery left (main + thumbnails)
- Info panel right: name, brand, price, variant selector, quantity, "Add to Bag" CTA, description accordion
- Data fetched from Supabase `products` table

### 3D. Cart Page (`/cart`)
- Line items with quantity controls, remove button
- Order summary sidebar
- "Proceed to Checkout" requires auth (redirect to `/auth` if not logged in)

### 3E. Checkout Page (`/checkout`) — Protected
- Single-column layout
- Address selection (from saved addresses or add new)
- Order summary
- Place Order button → creates order in Supabase

### 3F. Account Pages (`/account/*`) — Protected
- Sidebar nav layout: Orders, Wishlist, Addresses, Profile
- **Orders**: List of past orders with status
- **Wishlist**: Grid of wishlisted products
- **Addresses**: CRUD for saved addresses
- **Profile**: Edit name, phone, avatar

---

## Phase 4: Admin

### 4A. Admin Layout (`/admin/*`) — Protected + role check
- Sidebar layout using SidebarProvider
- Only accessible to users with `admin` role in `user_roles` table

### 4B. Admin Pages
- **Dashboard**: Order count, revenue summary, recent orders
- **Products**: Data table with add/edit/delete (dialog forms)
- **Orders**: Data table with status management
- **Categories**: CRUD for categories
- **Users**: View users list

---

## Phase 5: Hooks & State

- **`useAuth`** — Auth context hook
- **`useCart`** — Cart operations (add, remove, update quantity) via Supabase `cart_items`
- **`useWishlist`** — Toggle wishlist via Supabase
- **`useProducts`** — Fetch products with filters via React Query
- **`useOrders`** — Fetch/create orders

---

## Files Created/Modified (~40 files)

```text
Modified:
  index.html, src/index.css, tailwind.config.ts, src/App.tsx,
  src/components/ui/button.tsx

New — Layout:
  src/components/layout/Navbar.tsx
  src/components/layout/MobileMenu.tsx
  src/components/layout/CartDrawer.tsx
  src/components/layout/AnnouncementBar.tsx
  src/components/layout/Footer.tsx
  src/components/layout/MainLayout.tsx
  src/components/layout/AdminLayout.tsx

New — Auth:
  src/contexts/AuthContext.tsx
  src/components/auth/ProtectedRoute.tsx
  src/pages/Auth.tsx
  src/pages/ResetPassword.tsx

New — Pages:
  src/pages/Index.tsx (replace)
  src/pages/Category.tsx
  src/pages/ProductDetail.tsx
  src/pages/Cart.tsx
  src/pages/Checkout.tsx
  src/pages/account/Orders.tsx
  src/pages/account/Wishlist.tsx
  src/pages/account/Addresses.tsx
  src/pages/account/Profile.tsx
  src/pages/admin/Dashboard.tsx
  src/pages/admin/Products.tsx
  src/pages/admin/Orders.tsx
  src/pages/admin/Categories.tsx
  src/pages/admin/Users.tsx

New — Components:
  src/components/ProductCard.tsx
  src/components/ProductGrid.tsx
  src/components/HeroSection.tsx
  src/components/ProductCarousel.tsx

New — Hooks:
  src/hooks/useAuth.ts
  src/hooks/useCart.ts
  src/hooks/useWishlist.ts
  src/hooks/useProducts.ts
  src/hooks/useOrders.ts

New — Data:
  src/data/mockImages.ts (placeholder image URLs)

Migration:
  1 SQL migration with all tables, RLS, triggers, enums, seed data
```

---

## Technical Notes

- All prices displayed in BDT (৳ symbol)
- No guest checkout — cart/checkout routes protected
- Admin access gated by `has_role(auth.uid(), 'admin')` security definer function
- Product images use placeholder URLs (Unsplash jersey images) until storage is set up
- Transitions: 0.2s cubic-bezier(0.4, 0, 0.2, 1) on interactive elements
- No gradients, no rounded CTA buttons, no serif fonts

