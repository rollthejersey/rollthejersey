## Plan: Sports Updates + Floating Widget + Account Nav Scroll + Security

### 1. Sports Updates feature (api-football.com / API-Sports)

**Database (new migration):**
- `sports` table — id, slug, name, label, api_provider (`api-football`, `api-formula-1`, `api-cricket`), api_host (e.g. `v3.football.api-sports.io`), enabled (bool), widget_enabled (bool), sort_order, icon, default_endpoint (JSON: e.g. fixtures with league/season), created_at/updated_at
- `sports_api_keys` table (admin-only RLS) — id, sport_id, api_key, created_at. Or store key as Supabase secret per provider — see "Technical notes".
- Seed: Football (enabled, widget_enabled=true), Formula 1 (enabled), Cricket (disabled placeholder).
- RLS: public SELECT on `sports` (only enabled rows via policy), admin-only on api keys.

**Edge function `sports-updates`:**
- Takes `{ sport: slug, endpoint?: string, params?: object }`.
- Looks up sport row + key, calls `https://{api_host}/{endpoint}` with `x-rapidapi-key` / `x-apisports-key` header.
- 60s in-memory cache to avoid burning quota.
- Returns normalized JSON.

**Admin UI:**
- New page `src/pages/admin/SportsAdmin.tsx` — list/CRUD sports rows: enable/disable, toggle widget, set provider/host/default endpoint, edit API key (write-only field).
- Add nav link in `AdminLayout` "Sports Updates".

**Public Sports page `/sports`:**
- New `src/pages/Sports.tsx` with shadcn Tabs — one tab per enabled sport. Each tab fetches via the edge function and renders fixtures/standings/race schedule based on provider.
- Lazy route added in `App.tsx`. Add nav entry (if `nav_items` is admin-managed, surface via `NavigationAdmin`; otherwise just link in footer).

**Floating widget:**
- New `src/components/SportsFloatingWidget.tsx` — bottom-right card showing latest scores for sports where `widget_enabled=true`. Tabs inside if multiple. Close button hides for the session via `sessionStorage`.
- Mounted in `MainLayout` so it shows on all public pages but not in `AdminLayout`. Hidden on `/checkout` for cleanliness (configurable).

### 2. Account nav: 3 visible + horizontal scroll

In `src/pages/account/AccountLayout.tsx`, replace `grid grid-cols-3` mobile layout with a horizontal `overflow-x-auto snap-x` strip where each item is `basis-1/3 snap-start shrink-0`, mirroring the admin sidebar pattern from `.lovable/plan.md` item 3. Desktop layout unchanged.

### 3. Security fixes

Re-run `security--get_scan_results`, fix every actionable finding (RLS gaps, function search_paths, etc.). Update `security--update_memory` for any intentional exceptions.

### Technical notes

- Both keys are the same string; that's the API-Sports unified key. Stored encrypted in `sports_api_keys` (admin-only RLS, RPC reads it inside edge function via service role) — never sent to the client.
- Endpoints: football → `/fixtures?live=all` (host `v3.football.api-sports.io`), F1 → `/races?season=2026` (host `v1.formula-1.api-sports.io`), cricket later (host `v1.cricket.api-sports.io`).
- Widget poll interval: 60s while visible.
- Page transition shouldn't fire when switching tabs (already implemented in `RouteLoadingBar.tsx`).

Reply "go" and I'll start with the migration.