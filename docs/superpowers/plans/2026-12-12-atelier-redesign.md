# Atelier Redesign Implementation Plan (change_v1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (AGENTS.md mandates a single primary agent, so native inline execution). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the entire frontend in the approved "Atelier, balanced" world — MUI as the component base, bespoke Atelier theme on top — with full functionality, EN/FA+RTL, and zero test regressions.

**Architecture:** The app consumes `@/components/ui/*` primitives everywhere, so the plan rebuilds the kit's internals on MUI while keeping its exported APIs (pages inherit the new world without a 60-file rewrite). The shadcn sidebar family is the one exception: it is replaced by a purpose-built Atelier shell. Tokens, fonts, dark mode, and RTL live in one theme module.

**Tech Stack:** React 19, Vite, TanStack Router/Query, MUI v7+ (@emotion), react-hook-form, Tailwind 4 (layout utilities only), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-12-atlaskit-redesign-design.md` (change_v1); approved visual: `docs/design/change_v1.html`

## Global Constraints

- All colors/spacing/type/radius come from the Atelier theme tokens (`src/theme/atelier.ts`); Tailwind is for layout utilities only.
- Palette (light): bg `#fdf8f0`, card `#ffffff`, ink `#3d362c`, muted text `#8a7d6b`, accent gold `#d98e2b` / `#e9b44c`, hairlines `#f0e6d6` / `#eadfd0`; status green `#4a7c2f`, honey `#a3851a`, terracotta `#b05c30`. Dark: espresso `#14110d` bg, `#1f1a14` card, `#332b1f` hairline, cream text `#f3efe6`, gold accent unchanged.
- Type: Fraunces (headings/numerals), Inter (UI), Vazirmatn (FA). Self-hosted via @fontsource-variable packages.
- Every existing `data-testid` must survive unchanged. Never weaken/delete tests.
- RTL: every new component must render correctly under `dir="rtl"`; MUI gets stylis-plugin-rtl.
- Per-task gate: `bun run build` (tsc + vite) in `frontend/` passes. Full Playwright suite at phase ends.
- Stage ends: tests → inspect diff → commit → push origin/main → update `docs/progress.md` (AGENTS.md).

## Review Focus

1. **RTL flipped artifacts** — icons, margins, sidebar side. Test: set `dir=rtl` in a smoke test and assert no `.ml-1`-style physical margin regressions on the shell (e2e `i18n.spec.ts` extended in Task 5).
2. **Dark mode contrast** — cream-on-espresso text below 4.5:1. Test: manual audit pass in Phase 7; pinned by a dark-scheme snapshot of dashboard.
3. **FA strings missing** — a new English label rendering raw in FA. Test: grep every new t() key against `fa.ts`; part of Task 5 and each page task.
4. **Testid loss during kit rewrite** — a rewritten primitive dropping `data-testid` pass-through. Test: existing specs are the guard; run them after each kit task.
5. **Worst-case data** — long product names, 0-item lists, missing images breaking Atelier cards. Test: `break-ui` pass in Phase 7 on dashboard + items.

---

### Task 1: Foundation — dependencies, Atelier theme, fonts, RTL cache

**Files:**
- Create: `frontend/src/theme/atelier.ts`, `frontend/src/theme/EmotionCacheRtl.tsx`
- Modify: `frontend/src/components/theme-provider.tsx`, `frontend/src/index.css`, `frontend/src/main.tsx`, `frontend/package.json`

**Interfaces:**
- Produces: `createAtelierTheme(mode: "light" | "dark"): Theme` (MUI theme); `<AtelierProviders>` wrapper composing RTL emotion cache + MUI ThemeProvider synced to the existing light/dark/system setting.
- Consumes: existing `useTheme` (localStorage key, system detection).

- [ ] Step 1: Install `@mui/material @emotion/react @emotion/styled @emotion/cache stylis stylis-plugin-rtl @fontsource-variable/fraunces @fontsource-variable/inter`
- [ ] Step 2: Write `atelier.ts` with the exact palette above; typography scale (Fraunces for h1–h4/numerals, Inter for body, 14px base); 14px card radius, pill buttons; light + dark modes.
- [ ] Step 3: Write `EmotionCacheRtl.tsx` (stylis-plugin-rtl when `dir=rtl`) and compose providers in `main.tsx`; bridge existing theme-provider to MUI color scheme.
- [ ] Step 4: Swap `index.css` CSS variables to Atelier hex values (keep Tailwind variant structure and all RTL rules); add Fraunces/Inter font-faces next to Vazirmatn's.
- [ ] Step 5: Gate: `bun run build` passes; dev-server smoke — app renders in cream/ink/gold, dark toggle works.

### Task 2: Atelier kit — rebuild `components/ui` internals on MUI, same APIs

**Files:**
- Modify: `frontend/src/components/ui/{button,badge,card,input,label,textarea,checkbox,radio-group,switch,select,dialog,dropdown-menu,tabs,tooltip,separator,avatar,skeleton,table,pagination,alert,button-group,loading-button,password-input,sonner}.tsx`
- Keep: `form.tsx` (RHF plumbing) with MUI-styled field slots.

**Interfaces:**
- Consumes: `createAtelierTheme` from Task 1.
- Produces: identical exported names/props as today; all components forward `data-testid`; `variant` mappings: default→filled-gold, secondary→outlined-soft, outline→outlined, destructive→terracotta filled, ghost→text.

- [ ] Step 1: Re-skin Button, Badge, Card, Alert, Skeleton, Separator, Avatar (pure presentational — lowest risk first).
- [ ] Step 2: Re-skin form controls: Input, Label, Textarea, Checkbox, RadioGroup, Switch, PasswordInput, LoadingButton; verify RHF register/focus/error styles via login form in dev.
- [ ] Step 3: Re-skin overlays: Dialog, DropdownMenu, Tooltip, Select, Tabs, Popover-backed pieces; check focus trap and ESC.
- [ ] Step 4: Re-skin Table, Pagination, DataTable wrapper, sonner Toaster → MUI Snackbar/Alert mapping.
- [ ] Step 5: Gate: `bun run build`; run `frontend/tests/login.spec.ts` against dev backend if available (else manual dev smoke of login + create-item dialogs).

### Task 3: Atelier shell — top bar, sidebar, layout

**Files:**
- Create: `frontend/src/components/Shell/{AtelierSidebar,TopBar,PageHeader,PageGrid}.tsx`
- Modify: `frontend/src/routes/_layout.tsx`, `frontend/src/components/Sidebar/{Main,User}.tsx`, `frontend/src/components/{Brand/BrandSwitcher,Common/{Logo,LanguageSwitcher,Appearance}}.tsx` (restyle to shell APIs), delete `components/ui/sidebar.tsx` + `sheet.tsx` when no longer referenced.

**Interfaces:**
- Produces: `<PageHeader title subtitle actions />` (serif title + hairline) used by every page task; sidebar groups: Workspace (Dashboard, Studio), Catalog (Brand Import/Assets/Profile, Models, Products), House (Content, Social, Team, Admin-superuser); same nav paths as today; `TopBar` holds search pill, "New piece" menu trigger, avatar menu (UserMenu testid preserved), language + appearance toggles.
- Consumes: Task 1 theme; Task 2 kit.

- [ ] Step 1: Build `AtelierSidebar` (grouped, collapsible to icon rail, honey active bar, `side` follows `dir`).
- [ ] Step 2: Build `TopBar` + rewrite `User`/`BrandSwitcher`/`LanguageSwitcher`/`Appearance` for the top bar.
- [ ] Step 3: Rebuild `_layout.tsx`; mobile: sidebar becomes swipeable drawer (sheet behavior replaced by MUI Drawer).
- [ ] Step 4: Gate: `bun run build`; e2e `mvp-workflow.spec.ts` nav assertions still pass (paths unchanged).

### Task 4: Auth pages in Atelier

**Files:**
- Modify: `frontend/src/routes/{login,signup,recover-password,reset-password}.tsx`, `frontend/src/components/Common/AuthLayout.tsx`

**Interfaces:** consumes Tasks 1–2. AuthLayout becomes a centered ivory card with serif welcome and gold submit.

- [ ] Step 1: Restyle AuthLayout + the four routes; keep all testids (`email-input`, `password-input`, `sign-up`, etc.).
- [ ] Step 2: Gate: `bun run build`; `login.spec.ts` + `sign-up.spec.ts` + `reset-password.spec.ts` green (with backend) or manual smoke.

### Task 5: Dashboard page

**Files:**
- Modify: `frontend/src/routes/_layout/index.tsx`
- Create: `frontend/src/components/Dashboard/{StatCard,GenerationsLedger,GenerationsChart}.tsx`

**Interfaces:** produces `StatCard` (kicker/numeral/chip), ledger with generation status chips (Done/Running pulse/Failed), chart (MUI X Charts or token-styled bars) — mirrors `docs/design/change_v1.html`.

- [ ] Step 1: Build the three components + page; staggered fade-up entrance (CSS, respects reduced motion).
- [ ] Step 2: Add FA strings for any new labels to `i18n/fa.ts`.
- [ ] Step 3: Gate: `bun run build`; visual check vs change_v1 at 1440/768/390 widths, LTR + RTL, light + dark.

### Task 6: Catalog pages (brands, products, items, models)

**Files:** modify the brand (`profile/assets/import*`), products (`index/$id/new`), items, models (`index/$id/new`) routes and their `components/{Brand,Products,Items,Generations}` children to use `PageHeader` + kit.

- [ ] Step 1: Products (list → detail → new) as the pattern-setter: DataTable on Atelier Table, detail page with Atelier image plates.
- [ ] Step 2: Items, Models, Brand pages follow the same pattern.
- [ ] Step 3: Gate: `items.spec.ts` green; build passes; FA sweep on new labels.

### Task 7: Workspace pages (studio, content, social) and Admin/settings (team, admin, user settings)

**Files:** studio routes + `GeneratedImage`, content routes, social index, team, admin (+ `components/Admin`), settings (+ `components/UserSettings`).

- [ ] Step 1: Studio gallery (Masonry-ish grid of generation plates, running/failed states), content, social.
- [ ] Step 2: Team, admin, settings (appearance controls map to MUI ToggleButtonGroup).
- [ ] Step 3: Gate: `user-settings.spec.ts`, `admin.spec.ts`, `mvp-workflow.spec.ts` green; build passes.

### Task 8: Polish gate — a11y, motion, RTL/dark sweep, worst-case data

**Files:** cross-cutting fixes from findings.

- [ ] Step 1: impeccable-style audit: contrast, focus rings, 44px targets, keyboard nav; fix findings.
- [ ] Step 2: Motion review (`review-animations` rules): entrance choreography ≤600ms, interruptible, reduced-motion rest.
- [ ] Step 3: `break-ui` worst-case pass on dashboard + items; fix overflow/empty states.
- [ ] Step 4: Full Playwright suite green; `bun run build`; update `docs/progress.md`.
