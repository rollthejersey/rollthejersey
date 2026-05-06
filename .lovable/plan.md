# Plan

Five distinct improvements. Confirm before I implement.

## 1. Section Order — individual entries with parent label

Currently "Section Order" lists each top-level block once (Custom Product Sections, Custom Sections, Promo Banners, Hero Boxes). User wants every individual sub-item listed separately with its parent in brackets, so each can be reordered independently.

- In `src/pages/admin/LandingPage.tsx`, expand the `sectionOrder` source so:
  - Each entry in `landing_custom_product_sections` becomes its own row: `"<Title> (Custom Product Section)"`.
  - Each entry in `landing_custom_sections` becomes `"<Title> (Custom Section)"`.
  - Each `landing_promos` slot → `"<Slot Name> (Promo Banner)"`.
  - Each `landing_hero_boxes` entry → `"<Box Title> (Hero Box)"`.
- Persist new shape in `site_config.landing_section_order` as an array of stable IDs (e.g. `custom_product:<id>`, `hero_box:<id>`).
- Update `src/pages/Index.tsx` renderer to honor the granular order, rendering each individual section in the configured slot instead of grouped blocks.
- Backwards compat: when old grouped IDs exist, auto-migrate on first load.

## 2. Sticky admin sidebar while scrolling tables

In `src/components/layout/AdminLayout.tsx`, make the desktop sidebar `sticky top-0 h-screen overflow-y-auto` so it stays visible when scrolling long tables (Products, Customers, etc).

## 3. Mobile admin nav: show 3, horizontal scroll for the rest

On mobile (admin), replace the full-width vertical menu with a horizontal scroll bar showing 3 visible icons + label at a time, swipe sideways for the rest. Implemented in `AdminLayout.tsx` mobile branch with `overflow-x-auto snap-x` and `basis-1/3 snap-start` items.

## 4. Fingerprint (WebAuthn) login for admin & customers

Use the WebAuthn browser API (Touch ID / Android fingerprint / Windows Hello) — no native app needed.

- DB migration: new table `user_passkeys` { user_id, credential_id, public_key, counter, transports, device_label, created_at } with RLS so users only manage their own.
- New edge functions: `webauthn-register-options`, `webauthn-register-verify`, `webauthn-login-options`, `webauthn-login-verify` (using `@simplewebauthn/server`).
- Customer dashboard: new tab in `src/pages/account/` → "Security / Passkeys" where user can register fingerprint and see registered devices.
- Login pages (`Auth.tsx` and `AdminLogin.tsx`): add "Sign in with fingerprint" button that calls `navigator.credentials.get()` and exchanges the assertion with the verify edge function, which then issues a Supabase session via `signInWithIdToken` / magic admin sign-in flow.
- Admins use the same passkey flow — if the signed-in user has the admin role, AdminRoute lets them in.

Note: Supabase Auth doesn't natively issue sessions from WebAuthn assertions. I'll implement it by having the verify function call the Supabase Admin API to create a one-time magic link / `generateLink`, then complete sign-in client side. This is the standard pattern.

## 5. Logo upload → auto base64 everywhere

- In `src/pages/admin/SettingsAdmin.tsx` (or wherever logo upload lives), after upload:
  1. Read the uploaded image, convert to base64 data URI.
  2. Save both `logo_url` (CDN URL, for SEO/OG) and `logo_base64` (data URI, for instant render) into `site_config`.
- Update every consumer (`Navbar`, `Footer`, `MobileMenu`, `AdminLayout`, email function, favicon link if applicable) to prefer `logo_base64` for instant paint, falling back to `logo_url`.
- The `send-email` function already uses CID-embedded base64 — switch it to read `logo_base64` from `site_config` so admin updates propagate to emails too.

## Technical notes

- WebAuthn requires HTTPS — works on the published domain, not on `localhost` IPs.
- I'll add `@simplewebauthn/browser` and `@simplewebauthn/server` deps.
- Section order migration runs once client-side on first admin visit; no destructive DB change.

Reply "go" and I'll start with the migration for `user_passkeys` and the section-order refactor in parallel.