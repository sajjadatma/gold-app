# Progress

MVP1 execution status. Updated at the end of every completed stage.

## Zarnegar PWA branch — manual publishing, first slice

- Added post (1080 × 1350) and story (1080 × 1920) PNG downloads to approved content. The browser renders the existing private generated image with brand and product names using the bundled Vazirmatn font. The approved caption, CTA and hashtags copy separately.
- The content screen hides downloads before approval, and disables download and copy while edits are unsaved. This first slice uses a fixed template and renders locally. It does not implement persisted export snapshots or a server export API.
- Production build and Biome passed. Chromium downloaded and decoded both formats with Persian labels and a mocked authenticated image response. The full approval workflow and iPhone downloads were not run for this slice.

## Zarnegar PWA branch — dashboard, calendar, credits, and offline

- New sessions start in Persian and RTL. The dashboard shows today's Tehran calendar, available pilot credits, and approved content ready to download.
- The weekly calendar stores ideas and linked post or story drafts per brand. It supports date navigation, optional local time, and version checks when saving or deleting existing entries. Scheduling is manual.
- The pilot starts each brand at 100 units and displays one unit of historical usage per completed image generation. The balance is informational and does not block jobs or process payments.
- The production build ships the Persian manifest, icons, and service worker. Offline navigation displays a public fallback page. Private pages, media, and API responses are outside the service worker cache.
- Local QA uses isolated PostgreSQL and media storage, fake AI and Instagram, and a local mail catcher. The Persian mobile workflow verified brand setup, image upload, generation, caption, approval, both PNG downloads, clipboard, calendar persistence, credits and offline recovery. Separate API checks covered tenant isolation, validation and concurrent edit protection. Native installation on an iPhone was not tested.
- Verification: 166 pytest tests and all 65 Chromium tests passed. The production build, Ruff, Biome, and Chromium installability checks passed.

## Zarnegar PWA branch — feature consolidation

| Area | Overlap or conflict | Unified behavior |
| --- | --- | --- |
| Dashboard | Duplicate product counts and create buttons, generation chart and history repeated from Studio | Dashboard shows today's plan, credits and ready content, with one product and one generation shortcut. Studio owns generation history. |
| Workspace and brand | Multiple onboarding buttons, no brand picker in the active shell, and separate top-level import and asset entries | A single brand picker in the shared shell. The first brand is created from the empty state. Profile, import and assets share one section. |
| Catalog | Template Items and jewelry Products were parallel catalogs | Products is the only catalog UI. The old URL redirects and the existing Items API and records remain intact. |
| Photography and models | Both belong to the product image workflow but serve distinct roles | Studio produces and reviews images. Models remain available for photography that uses a model; product images stay in Products. |
| Drafts and approval | Reopening a generated asset could create a duplicate draft; automatic caption regeneration could leave stale approval | The studio reopens the original draft, and the API serializes create requests per asset. Caption regeneration clears approval. |
| Publishing | Direct Instagram publishing competed with manual download | Content offers one manual workflow: review, approve, download post and story, and copy caption. The social URL redirects. Existing publishing data and API remain available for compatibility. |
| Calendar and credits | Summary counts could use different criteria from detail pages | Dashboard and Content share the download readiness rule. Calendar manages plans and Credits owns the generation usage history. |
| Settings, team and admin | Distinct personal, brand, and system responsibilities | Kept as separate areas. Unused alternate shells and template footer links removed. |
| PWA | Offline fallback is a distinct app capability | The same dashboard and content routes are used when installed. The public offline fallback stays separate from private app data. |

Verification: the production build, Ruff and Biome passed. The isolated backend suite passed 166 tests and the Chromium suite passed 57. Browser checks covered manual exports at 1080 × 1350 and 1080 × 1920, calendar, credits, offline recovery, and brand switching without overflow at 360 px. The removed template catalog UI tests were replaced by a bookmark redirect check. The Items and publishing API regression tests remain in place.

| Stage | Scope | Status | Commit |
| --- | --- | --- | --- |
| T00 | Bootstrap & baseline | complete | `3ad0d4f` |
| T01 | MVP contracts | complete | `4f3277f` |
| T02 | Brand + multi-tenant access | complete | `089d99f` |
| T03 | Private storage | complete | `a712bd9` |
| T04 | Brand import | complete | `df11d1f` |
| T05 | Brand intelligence | complete | `45fc6e6` |
| T06 | Brand validation & activation | complete | `b4db9de` |
| T07 | Real & virtual brand models | complete | `c76ad5f` |
| T08 | Product catalog | complete | `9eafa7f` |
| T09 | AI generation foundation | complete | same-as-T10 |
| T10 | AI photography studio | complete | `a0cdd53` |
| T11 | Product integrity evaluation | complete | `c083049` |
| T12 | Caption & content draft | complete | `c083049` |
| T13 | Approval workflow | complete | `33c6ed9` |
| T14 | Instagram publishing | complete | `60e777d` |
| T15 | Complete E2E workflow | complete | `ce35f4d` |
| T16 | Hardening | complete | `4973c7e` |
| T17 | Delivery | complete | pending push |

## Baseline notes (T00)

- Repository started from `fastapi/full-stack-fastapi-template`; `upstream` points at the template, `origin` at the delivery repository.
- Host port `5432` is occupied by a pre-existing local PostgreSQL installation. The project database is mapped to host port `5433` (`compose.override.yml`) so the unrelated local database is never touched.
- `DATABASE_URL` in the local `.env` targets `localhost:5433`.
- The template tracks `.env`; it has been untracked and ignored. `.env.example` contains placeholders only.
- `backend/alembic.ini` now sets `prepend_sys_path = .`, and `backend/scripts/prestart.sh` runs `python -m app.initial_data` so the backend package is importable when commands run outside Docker.
- Baseline backend suite: 58 passed.
- Baseline frontend production build: passed.

## Post-delivery changes

- Dashboard logout button.
- Brand-book PDFs are read in full from embedded text; real AI analysis is chunked across the document and unknown sections are stored in `additional_sections`.

- Added English/Farsi localization with RTL, Persian dates, persisted language selection, and a sidebar/auth language switcher.

- Full-app acceptance pass completed with downloaded real assets, rich brand-book PDFs, scanned OCR, admin/items CRUD, and both languages; fixed discovered parser, settings-form, and English enum-label issues.

## Isolated full-app QA — 2026-11-01

- Complete: 166 backend tests, 65 browser tests against Redis and one real arq worker, and 27 additional live API/worker checks passed.
- Fresh PostgreSQL databases and private storage isolated test cleanup from the existing development data. External AI/OCR and Instagram calls were disabled or faked.
- Fixed PDF typographic-apostrophe headings losing `donts`, asynchronous publishing UI failing to follow worker completion, profile field labels, and missing Farsi labels.
- Made the Farsi browser test self-contained, added profile-edit persistence coverage, and excluded generated test artifacts from Biome.
- Ruff, mypy, Biome, TypeScript/production build and diff review passed. OpenAPI unchanged. Ten main Farsi pages checked at a 390×844 mobile viewport without document overflow.
- Detailed evidence, original failures, fixes, screenshots and scope limits: [QA report](qa/2026-11-01.md).

## 2026-12-12 — Atelier frontend redesign (change_v1), Phase 1

- Locked design: MUI base + bespoke "Atelier" theme (change_v1, `docs/design/change_v1.html`, spec `docs/superpowers/specs/2026-12-12-atlaskit-redesign-design.md`), plan `docs/superpowers/plans/2026-12-12-atelier-redesign.md`.
- Foundation: MUI + emotion installed (React 19, RTL stylis plugin), Atelier light/dark tokens (`frontend/src/theme/atelier.ts`), Fraunces/Inter variable fonts bundled, index.css tokens swapped (cream/ink/gold, espresso dark).
- Shell: new `components/Shell` — grouped collapsible Atelier sidebar (Workspace/Catalog/House, honey active bar), top bar (theme/language/user menu, testids preserved), mobile drawer, `PageHeader` pattern, Gold Studio wordmark replacing FastAPI logo; old shadcn sidebar/sheet removed.
- Kit: buttons now pill + gold hover; LoadingButton deduped to canonical variants; motion utilities (staggered fade-up, status pulse, gold bar draw) all reduced-motion safe.
- Auth: Atelier split-panel layout (ivory form card + gold brand panel); login/sign-up/reset verified.
- Dashboard: rebuilt with stat plates, generations ledger with status chips, generations-per-day chart, real data; FA strings added.
- Verification: TypeScript production build green; full Playwright suite 65/65 (login, sign-up, reset, items, admin, i18n/RTL, user settings, MVP workflow with fake providers); Biome clean.
- Remaining plan tasks: catalog page headers polish (Task 6), workspace/admin pages (Task 7), final polish gate (Task 8).
- Tasks 6–7 done: PageHeader pattern adopted across all 15 catalog/workspace/admin routes; studio/content/social/team/admin/settings verified visually in dark mode.
- Task 8 done: contrast fix (small gold text darkened to 4.5:1), motion review (all animations reduced-motion safe), worst-case data handled structurally (truncate, empty states, image fallbacks). Full Playwright suite 65/65, Biome clean, build green. Deferred minors: white-on-honey button text contrast in light mode (~2.6:1, kept per approved mockup); full break-ui browser stress pass replaced by structural coverage.
Main-section redesign pass: products catalog plates (inset ivory frame, SKU, count context), content editorial cards (generated-image thumbnails, status chips, publish-ready count), social connection status strip + grouped 2-col form with helper text, team member cards (avatars, full-width rows) replacing bare table, shared EmptyState component. Verified visually in browser + full suite 65/65 + lint clean.

## 2026-12-12 — change_v2: canvas layout + stone/gold token system

- Approved reference `docs/design/change_v2.html`; spec updated (change_v2 section).
- Tokens: stone scale (ink #1C1917, ground #FAFAF9, lines #E7E5E4), gold split — #A16207 text / #E8B33B→#B45309 surfaces; dark espresso variant; radius 1rem.
- Fonts: Manrope variable (UI ladder 400–800, tabular numerals), Fraunces display, Material Symbols Rounded self-hosted (outline → filled on active), Arad variable installed for FA (Vazirmatn fallback); EN font stack excludes Persian fallbacks (i18n contract).
- Shell: CanvasShell — porcelain page with living three-blob gradient (26–38s transform-only loops, will-change on ambient only), one white canvas, pill nav with dark active pill + full nav parity (Brand Import/Assets/Profile, Models, Admin), floating icon rail (button semantics, a11y-safe), mobile drawer; testids preserved (theme-button, light/dark-mode, user-menu).
- Motion system in index.css: entrance 300ms/40ms stagger, grow bars, gold sheen, running halo, spring/damped easings — all resting under prefers-reduced-motion.
- Dashboard rebuilt per change_v2: greeting, catalog card with brands row, gold AI-generations hero with quota, products card, 7-day chart, recent generations table with status chips; greeting renders for brand-less users (regression caught by suite).
- Verification: production build green, Biome clean, full Playwright suite 65/65.

## 2026-12-13 — change_v3: single navigation (pin-style glass sidebar)

- Decision (ui-ux-pro-max): sidebar over top-bar nav — hierarchy support, Farsi label widths (top bar already overflowed once), removes the overloaded-nav anti-pattern. Reference pin: dark glass sidebar with expandable group, dashed CTA, profile footer.
- GlassSidebar: always-dark ink glass; logo + collapse chevron (persisted); primary nav; expandable Brands group (default open, tree connector, RouterLinks); dashed "New piece" CTA; profile footer (email-first when no name). Collapsed = icon rail with tooltips.
- CanvasShell top bar: brand name + language/theme/user only (testids preserved); mobile drawer renders the sidebar.
- Bug fixes along the way: RTL table grid, FA translations, reduced-motion bar visibility, ambient-gradient clipping (scrollbars), pill-nav overflow, SPA navigation (RouterLink), Tailwind .table-row collision.
- Verification: build green, Biome clean, Playwright 65/65.

## 2026-12-13 — break-ui pass on change_v3 shell + dashboard

- Dev-only toggle (bottom-center, `?data=demo|worst|empty|one`) with a realistic worst-case fixture: `utils/worstCase.ts` (74-char email, 52-char FA org name, diacritics, one-letter brand, emoji brand, 1284 counts). Never ships to production.
- Fixed: FA worst-case brand names blew the bento grid horizontally (min-width:auto on flex/grid children) — min-w-0 + truncate + title on brand tiles and bento children.
- Fixed: raw "1284" — Intl.NumberFormat via new `formatNumber(locale)` in the i18n context (fa-IR ↔ en-US).
- Fixed: no length limit on brand/product names — 255-char max now in BrandCreate/ProductCreate schemas and both create forms; client regenerated per OpenAPI.
- Held up: sidebar profile truncation, top-bar brand truncation, generations table under worst data, empty/one states, RTL + dark.
- Verification: all four toggle states overflow-free, build green, Biome clean, Playwright 65/65.

## 2026-12-13 — UX fixes: account placement, collapse arrow, RTL arrows, light mode

- Account display consolidated: interactive menu in the sidebar footer (pin pattern); top bar repeats it only below md (conditional render, single user-menu testid instance per view). User gained a compact avatar-only trigger for the collapsed rail.
- Collapse chevron: stacked under the logo in collapsed mode (was clipped by overflow-hidden); rtl-flip utility mirrors chevrons and text arrows in RTL.
- Directional arrows ("View all →" etc.) flip in RTL via .rtl-flip.
- Sidebar nav got a thin dark scrollbar; light mode verified (porcelain canvas + dark glass sidebar reads as intended).
- Verification: build green, Biome clean, Playwright 65/65.

## 2026-12-13 — motion & transitions applied (six-part spec)

- Route swaps: TanStack `defaultViewTransition: true` + `::view-transition-*` CSS (exit 140ms, enter 320ms rise; reduced-motion renders instantly). Chromium-native, graceful no-op elsewhere.
- Dialogs: open 200ms spring (zoom .95→1 + scrim fade), close 150ms — exit faster than enter; radius to 18px.
- Number pop: stat values replay a spring pop keyed by value (products, generations).
- Status chips: spring-in on status change (keyed remount).
- Skeleton-resolve: content rises in when loading completes.
- Motion token scale added to index.css (--d-fast/base/slow, --e-enter/exit/spring) + prefers-reduced-motion coverage for every new animation.
- Verification: build green, Biome clean, Playwright 65/65; VTA supported in the runtime browser (startViewTransition present).

## 2026-12-13 — light-mode surfaces: pairing 1 (user-picked)

- From 10 previewed C-pairing variants, user picked "Classic greige": ground #f1f0ec, canvas #fdfcfa, tinted cards/muted #f7f5f1, borders #e8e6e1 (light mode only; dark untouched).
- Preview-first workflow: 10-panel live comparison, user picked, applied to tokens, verified in browser (EN light + FA), suite 65/65.

## Persian localization — Stage 1 (locale foundation) — 2026-12-16
- Backend: per-user locale profile on User (language/calendar/digits, Literal-validated in API schemas), Alembic migration a3f1c2d4e5b6 with fa/jalali/persian defaults; tests 171/171.
- Frontend adapter layer: lib/persianDate.ts (jalaali-js conversions incl. Esfand-30 leap, Jalali weekday Sat-first, Tehran today), lib/persianNumber.ts (digit folding fa/ar→latin, Persian separators), lib/persianText.ts (ي→ی ك→ک search folding, ZWNJ strip); tehranDate.ts delegates to it.
- i18n: calendar + digits prefs in I18nProvider; formatDate/Number honor prefs (English always Latin digits); settings panel "Language & region" persists to /users/me; UserLocaleSync adopts server profile after login.
- Frontend unit harness: vitest (48 tests) with jsdom polyfills for Radix; E2E deferred to Phase 9.

## Persian localization — Stage 2 (Jalali calendar + time) — 2026-12-16
- DateCalendar: react-day-picker v10 + date-fns-jalali adapter; Jalali grid with Persian month names, Saturday-first, RTL; Gregorian mode for English; ISO Gregorian in/out (API contract unchanged).
- TimePicker: 24h hour + 5-minute-step selects, Persian-digit labels by default, "HH:mm" contract.
- Planner: native date/time inputs replaced; optional time via checkbox; entry list times digit-aware.
- Frontend unit tests 60/60 (vitest); timezone-safe ISO extraction (local fields) pinned by tests.

## Persian localization — Stage 3 (price input + RTL utilities) — 2026-12-16
- PriceInput: accepts Persian/Arabic/Latin digits, stores plain Latin digits, live grouped Toman preview; no Rial↔Toman conversion.
- Ruling: mvp-1 has no pricing fields yet (they exist on design/m3-expressive); PriceInput integration deferred until pricing merges.
- Shared UI components converted to logical CSS properties (ps/pe/ms/me/text-start) so RTL and LTR both hold.

## Persian localization — Stage 4–5 (AI content language + emails + E2E) — 2026-12-16
- Brand content_language (fa|en): model+migration, owner-only PATCH /brands/{id}, caption prompts and fake provider produce Persian or English independently of each viewer's UI language; client regenerated.
- Emails localized per recipient: Persian/English password-recovery and new-account templates with RTL direction, driven by the user's language.
- Verification: backend pytest 181/181; frontend vitest 67/67; tsc/lint/build clean; Playwright E2E 57/57 (fa + en flows) against the worktree stack (:5174 frontend, :8001 backend, app_persian DB).
- Fixes surfaced by E2E: stable adoptProfile (server profile could revert fresh locale choices), header language switcher persists to server, settings tab slice regression.
