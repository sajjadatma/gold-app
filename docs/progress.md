## Mandatory BiRefNet HR product lock — feature/terra-vision

- Reuse a private mask per brand and identical primary photo bytes. The single worker serializes misses. Preserve supplied alpha or run pinned BiRefNet HR offline. See docs/studio-v2.md for runtime setup.
- Generate only backgrounds. Composite the original locally across previews, finals and edits. Block on-model creation and unavailable masks. Keep historical results readable. Verify opaque pixels after proportional scaling and slicing. Manual inspection of thin edges, missing details and holes remains necessary.
- Checked local inference on the bracelet, stored mask reuse, all nine tiles and three final formats with synthetic backgrounds. No paid provider calls. Backend regression suite 158 passed. Frontend 381 tests and 225 Storybook checks passed. Mocked Playwright flows passed at 375 and 1440 on 5175.

## Automatic product lock — feature/terra-vision

- Prefer original transparent layers and locally isolate a single gold piece on light neutral backgrounds for non-model Smart jobs. Reuse the private mask through follow-ups, generate empty backgrounds only, add diffuse colour spill and contact shadows, and verify opaque pixels after compositing. Display the actual strategy and explain fallback before submission.
- Checked the existing bracelet JPEG locally on synthetic backgrounds. Inspected the isolated piece, then verified opaque pixels in all nine tiles and square, story and post formats. This does not validate every mask boundary or a live provider render.
- Passed 146 backend tests including an 11-link JPEG, 379 frontend tests, 223 Storybook tests, build and two mocked browser flows on 5175. Studio and API health 200. No paid requests.

## Direct reference generation — feature/terra-vision

- Removed Terra inventory, verification and manual rechecks from Studio, including the vision adapter and configuration. Regenerated the client. Prior reports remain available for older assets.
- Generate with ordered originals and optional scene guide. Keep product identity and scale instructions, brand palette, geometric checks, pixel protection and manual comparison. No new analysis fees or automatic requests.
- Replaced retired Terra-specific tests with direct submission checks for one, two and five original views, recovery, reference order and absence of separate provider calls.
- Passed 143 backend tests, 379 frontend tests, 9 Storybook tests, build and both mocked Playwright flows on 5175 (375 and 1440 px). Studio and API health returned 200. Live output fidelity was not measured. No paid requests.

## Terra review recovery — feature/terra-vision

- Keep mandatory inventory and strict local validation. Send three native-resolution rows of three separate crops with explicit candidate order and a flat response schema. The historical HTTP 400 has no retained provider explanation. Live interoperability remains unverified.
- Let users proceed with a warning on unavailable or uncertain reviews. Keep rejected and suspect choices blocked. Offer an explicit vision-only recheck of saved grids against owned originals without relying on cached counts. Serialize rechecks and reuse completed reviews. No automatic retries.
- Inventory validation checks internal consistency, not independent physical counts. Existing cached inventories are unchanged.
- Passed 166 backend tests, 379 frontend tests, 9 changed Storybook tests, build and 375/1440 Playwright flows on 5175 with mocked provider responses. Studio and API health returned 200. No paid requests.

## Terra v3 inventory and verified selection — feature/terra-vision

- Cap vision inputs at 2048 px. Include two overlapping detail crops of large primary sources in the same inventory request. Require numbered link appearance and pattern records, validate their sequence, and isolate older cached inventories.
- Gate new Kie final and similar submissions on complete expert review and acceptance of the selected cell. Preserve access to existing results. Record sanitized transport errors without paid retries.
- Passed 165 backend tests, 379 frontend tests, 9 affected Storybook stories and the frontend build. Verified full and detail input dimensions locally on the bracelet source. No paid generation or live vision request.

## Terra validation and Studio feedback — feature/terra-vision

- Request structured inventory and review responses through Kie. Normalize unambiguous integer representations locally and keep required details, ordered link counts, review thresholds and existing vetoes intact.
- Separate missing visual evidence from technical failures. Log validation paths and codes without response contents. No repair requests, automatic retry or cache migration.
- Verified 160 backend tests, 378 frontend unit tests, 8 changed Storybook stories and a production build. No paid Terra request.

## Terra product vision — feature/terra-vision

- Smart Studio uses GPT-6.1 Terra through Kie Responses with medium reasoning for the required inventory, one nine-crop review and the independent final check. Separate cached inventories by brand, model and ordered source digests.
- Keep geometric and pixel checks. Skip DINOv3 in Smart Studio. Reject incomplete or refused model replies without retrying paid work.
- Verified 148 backend tests, frontend build, two fixture previews on 5175 (375 and 1440 px), API health and worker status. No paid live request.

## Required product passport — feature/studio-formats

- Smart grid v8 requires a validated v2 inventory before new Kie image submissions. Cache by brand and ordered source contents. Stop on unavailable or inconsistent inventory, release the reservation, and offer source replacement without automatic retries.
- Preserve physical layout and link sequence across all nine cells and finals, ahead of style, setting and crop. Retain individual crop reviews and final comparison. Local adjustments remain local.
- Verified with 110 Smart API tests, 377 frontend unit tests, 221 Storybook tests and two Playwright previews (375 and 1440 px) with fixtures. No live paid generation.

## Studio image viewer — feature/studio-formats

- Use the library viewer for Studio sources, style examples, all nine preview cells, the selected suggestion, reference and final images. Opening a preview does not change selection or bypass fidelity checks.
- Show the whole image first, zoom up to 400%, scroll or drag to inspect details, and reset to fit. Keep contact sheet cells square on wide and tall screens.
- Browser coverage checks nine crop positions and zoom, mouse drag, reset and Escape on 375px and 1440px layouts with simulated generations.

## Studio formats and reusable uploads — feature/studio-formats

- The main Studio uses the nine-preview workflow exclusively. Added editorial, velvet and flat lay sets with nine directions each. Existing generations remain accessible.
- Square previews preserve tile boundaries. Product 1080×1080, post 1080×1350, story 1080×1920 and custom dimensions (320–2048 per side, ratios 9:16 to 16:9) are export sizes. The nearest supported provider frame is fitted locally at the existing 1K tariff, before compositing protected pixels. AI edits inherit dimensions until the user crops manually.
- Repeated uploads opt into reusing active originals in the same brand or product. Other clients keep their duplicate conflict behavior.
- Verified build, 376 frontend tests, 220 Storybook tests, 122 isolated API and image tests, and browser workflows at 375 and 1440 on 5175. Tested generation with fakes only.

## Menu hover refinement

- Removed the inset stripe that curved around pill ends. Use a muted fill for pointer hover and a neutral inset outline for keyboard focus away from the pointer.
- Added shadow regression checks and inspected the unread filter on mobile and desktop at port 5175.

## Shared interaction feedback — feature/quick-gold-pricing

- Use a subtle row fill for menu focus and an inline marker for keyboard navigation. Use a single outline on controls and lighter press and hover movement. Respect forced colors and reduced motion.
- Build, 97 Storybook checks and five browser scenarios passed on 5175, including pointer hover and arrow navigation in the inbox.

## Notification panel — feature/quick-gold-pricing

- Keep filters and read actions visible above a bounded list. Distinguish previews, failures and finished images. Reflow the toolbar on narrow screens.
- Build, 219 Storybook tests and five Playwright scenarios with a simulated inbox passed on the feature checkout.

## Always-visible pricing breakdown — feature/quick-gold-pricing

- Keep item calculations visible in the summary for current and saved quotes. Mobile summary scrolls with the page. TypeScript, eight Storybook checks and both responsive browser scenarios passed.

## Unified quote summary — feature/quick-gold-pricing

- Moved the per-piece breakdown into the current and saved quote card. The keyboard-accessible toggle keeps amounts and actions above the details. Expanded mobile cards scroll with the page.
- Passed 373 frontend tests, eight changed Storybook checks, two browser scenarios with fixtures at 375 and 1440 pixels, TypeScript and production build.

## Dedicated pricing page — feature/quick-gold-pricing

- Moved the header and product shortcuts to /pricing with optional product search parameter. The responsive summary stays alongside the form on desktop and above it on mobile. Formatted Persian numbers update during editing while the API keeps canonical strings.
- Passed 373 frontend tests, eight changed Storybook checks, TypeScript, production build and two fixture-backed Chromium flows on 5175 at 375 and 1440 pixels. Covered keyboard access, middle-of-number edits, decimals, history, product links and delayed responses. No backend or database change.

## Stable quote entry — feature/quick-gold-pricing

- Keep the breakdown mounted and reserve the pending total height during recalculation. Calculated values clear until the new response arrives. Copy and share remain unavailable while pending.
- With 600 ms fixture latency, repeated rate-entry shifts dropped from 73 px at 375 and 58.5 px at 1440 to zero. Added regression checks for input coordinates during a held request. Passed both browser scenarios, 373 frontend tests, eight changed Storybook checks, TypeScript and production build.

## Quick Gold Pricing — feature/quick-gold-pricing

- Added sell, buy and exchange quotes in the header and product detail, optional product purity, owner defaults, rate refresh/manual entry and per-membership history. See [pricing setup and rounding](quick-pricing.md).
- Applied additive revision 6a17bcd002af on the isolated preview. Passed 453 backend tests, 372 frontend unit tests, 117 changed Storybook checks, two Chromium scenarios (375 and 1440), TypeScript, build, scoped mypy, Ruff and Biome. Browser scenarios use fixtures. No live Navasan credentials or device sharing verification.

## Studio owns photography style — feat/product-passport

- Removed the Brand Kit style selector, style metadata in the API and client, and brand influence on scene ranking, lighting and prompt style. Legacy profile versions remain intact. Smart styles, Classic scene preferences, brand palette, signature export and product safeguards remain independent.
- Passed 432 isolated backend tests, 365 frontend tests, 213 Storybook checks, TypeScript and build. Verified mocked Studio and brand form saves at 375px and 1440px. Confirmed the live 5175 OpenAPI schemas and both routes. No paid render or integration into dev.

## Realistic jewelry scale — feat/product-passport

- Anchor product generation to wearable size, prefer macro framing and remove room-scale staging cues. Smart sessions snapshot catalog size when present. Existing visual review checks same-depth proportions per crop and final. A clear scale mismatch blocks the suggestion regardless of score and warns on the final.
- Passed 431 isolated backend tests, 364 frontend tests, six changed Storybook checks, TypeScript and build. Verified 5175 Studio, API and worker. Vision responses were simulated. No paid rendering or merge.

## Simplified Studio results — feat/product-passport

- Kept automatic checks and qualitative warnings. Removed numeric scores, comparison confirmation and the extra paid version action. Preserved editing, prior results, download and save. Floor displayed shared balances and Smart quotes while retaining original request values.
- Passed 364 frontend tests, 213 Storybook tests, TypeScript and build. Mocked browser flows passed on 5175 at 375px and 1440px, including alternate references, closing comparison without a submission and reopening the existing final.

## Product passports and expert checks — feat/product-passport

- Based on approved dev bf7b7bd. Added validated, tenant-scoped visual inventories keyed by ordered original image content. Kie Smart generation retains the previous opaque pixel and geometry checks. A single vision request assesses nine individual crops, with a fresh comparison for finals and AI edits. Confirmed differences override scores. Incomplete checks do not certify outputs. Manual edits remain free and download/save remain optional-review actions.
- Passed 424 isolated backend tests, 367 frontend tests, 216 Storybook checks, type checks, build and mocked 375px/1440px Studio flows on 5175. Verified 5175 API and worker selection. No paid requests. Live accuracy, pricing and threshold calibration remain unverified. No merge of this feature into dev.

## Nine Smart preview checks — feat/brand-signature

- Smart grid v7 assigns real source views to all nine scenes and checks the individual crops before storage. Locked grids require identical opaque product pixels. Reconstructed grids use local geometric screening, show the assigned original alongside the suggestion and block suspect cells before new final/similar charges. Inconclusive results remain selectable with a warning. Final comparison is still optional.
- A read-only sample of 54 earlier reconstructed crops against primary references was inconclusive throughout. The screen cannot certify identity. Trial automatic cutouts lost edge detail and were excluded.
- Passed 415 isolated backend tests, 366 frontend tests, 10 Storybook checks, type check, build and mocked 375px/1440px browser flows. Verified 5175 Studio, API and worker. No paid generation or merge.

## Optional Smart product comparison — feat/brand-signature

- Completed finals and edits can be downloaded, exported with a signature, saved, planned and drafted before comparison. Older pending results also work without migration. Save and download do not create manual confirmation. A short reminder links the workflow to optional version-specific comparison. Existing product protection, ownership and publishing checks remain in place.
- Passed 413 isolated backend tests, 364 frontend tests, 8 affected Storybook checks, type checking and build. Mocked browser tests verified saving and downloading before confirming at 375px and 1440px, plus branded download at 1440px. Verified UI and API on 5175. No paid generation or merge into dev.

## Product fidelity in branded Smart sessions — feat/brand-signature

- Integrated the original-layer and per-version comparison safeguards from 0274dbc with the mandatory brand palette. New eligible non-model cutouts use the source layer over empty backgrounds. Grid cells, final and edited versions check fully opaque pixels against the proportionally scaled layer. Missing backing scenes or failed pixel checks stop the protected path.
- For single-view reconstruction, explicitly preserve orientation and do not invent hidden surfaces. Explain reconstruction risk before final generation. Require creator comparison before Studio downloads (including branded PNG), saving, planning and drafting. The underlying preview remains accessible for comparison. See [the limits of image preservation](studio-v2.md#استاندارد-حفظ-هویت-محصول-طلا-در-زرنگار).
- Regenerated the API client. Passed 413 isolated backend tests, 363 frontend tests, 212 Storybook component checks, build and type checks. Mocked Smart flows passed at 375px and 1440px. Verified 5175 API, worker and UI. No paid generation or merge into dev.

## Studio brand signature — feat/brand-signature

- Added mandatory scene colors from the generation's saved profile at the provider boundary, including Smart grids, finals, AI edits and classic photography. Branded grids vary composition instead of assigning unrelated palettes. Unconfigured brands keep the existing style choices. Manual pixel adjustments do not invoke a provider.
- Studio shows active colors and links to the kit. Smart finals and classic exports offer a separate full-resolution PNG with the original logo and editable brand name in the appropriate kit font. Position, size and opacity are local to the export. Library originals remain clean.
- Verified 405 backend tests on isolated PostgreSQL, 355 frontend tests, 14 changed Storybook checks, type checking, build (existing chunk warning) and mocked browser flows at 375 and 1440px. Checked port 5175 and the API. No paid model calls or merge into dev.

## Today’s publishing plans — feat/hig-workspace

- Dashboard and calendar share the daily list, ordered by Tehran time with untimed items last. The dashboard opens on today. The calendar retains week navigation. Each plan shows its next action, and daily progress counts manual publication confirmations. Previous unfinished plans stay collapsed.
- Post and story plans can start from the same product. Scheduling an already linked draft makes an independent copy so later caption edits do not affect the other plan. Studio creates its own draft for a linked plan. Existing records were not backfilled. No API schema or migration changes.
- Verified 407 isolated backend tests, 359 frontend tests, 208 Storybook checks, frontend build (existing chunk warning) and five mocked browser flows spanning 320–2512px. Verified dashboard, planner and API health on 5175. Integrated the calendar and dashboard changes into dev separately from Smart Studio. No promotion to mvp-1.

## Interior pages and library viewer — feat/hig-workspace

- Continued the selected feature on 5175. Extended the dashboard’s photo treatment to the catalog, library, assets and models with compact artwork for phones. Revised product cards, the photo shortcut, creation form, archive and trash controls. Studio now places the upload area and illustrated style choices side by side when space permits.
- Added a keyboard-accessible viewer for original and generated library images using the existing private media components and dialog. Moved the library filters to a rail on wide screens. Returning from a draft opens the content tab.
- Reorganized planning, brand palette, model setup, team roles, administrative rows, account navigation, credits and authentication. Kept generation, charges, access checks and service connections unchanged.
- Updated the [design guide](design/hig.fa.md), [audit](design/audit.fa.md) and Storybook examples. Both builds, 348 frontend tests and 259 Storybook tests passed. Checked the signed-in Studio with an existing brand and captured 18 sample pages in two themes at 375 and 1440 pixels. No provider jobs or data edits.
- After restarting the stopped feature preview, all 40 reflow cases passed across 28 URLs each in Chromium and WebKit. Added library keyboard and mobile admin overflow coverage, and used the existing calendar fixture’s asset match for compatibility with the ES2020 test target. The full type check, five calendar cases and two Smart Studio flows passed.

## Returning-brand dashboard — feat/hig-workspace

- Confirmed the selected feature checkout was already served on 5175. The signed-in home with existing products had kept the old layout. Replaced the small side panel with a wide photo header and direct creation actions, placed the onboarding checklist first for new brands, and bounded the calendar beside recent work.
- Show up to three completed image requests for the current brand even without content drafts. Exclude suggestion sheets, link to each image request and its library, and route draft status links to the content tab. Reused existing data and private image downloads. No generation, provider charge, API or database change.
- Verified the open signed-in Chrome dashboard and 56 isolated dashboard combinations in Chromium and WebKit, including 2512px. Added dashboard stories and expanded the calendar regression test. Frontend and Storybook builds, 338 Vitest checks and 184 changed Storybook checks passed. Bundler size warnings remain. See [review](design/audit.fa.md) and [design guide](design/hig.fa.md). Pending user approval for integration.

## HIG workspace — feat/hig-workspace

- Based on dev at 68eba80. Unified public and signed-in layouts, responsive navigation, titles, action hierarchy, error and empty states, keyboard controls, dialogs and motion. Updated product, studio, library, brand, calendar, credits, team and account views with shared components. No API or database changes.
- Added the Design system/Workspace examples, local fixtures and isolated Storybook navigation. Directly opened nine built stories, including each of the six previously location-dependent router examples. The frontend and Storybook builds, TypeScript, 333 Vitest tests including stories, 218 Storybook component checks and six mocked calendar and studio flows passed. Build output still reports large bundles. CSS checks warn about reduced-motion overrides and selector ordering.
- All 40 browser cases passed across 28 URLs per case on 5175. Browser evidence and open hardware checks are recorded in [the interface review](design/audit.fa.md). Use the [design guide](design/hig.fa.md) and [reflow suite](../frontend/tests/hig-workspace.spec.ts) for follow-up checks. No real provider calls or destructive actions. Awaiting user review before integration.

## Workspace motion — feature/smooth-interactions

- DS10, UX02, UX03, UX06, UX07. Path changes animate the workspace while the navigation stays anchored. Tabs, catalog views, disclosure panels, filter controls, menu surfaces and sidebar states share short transitions. Native details use intrinsic height where supported and a fade fallback elsewhere. Reduced motion skips spatial movement.
- Checked TypeScript, 85 unit tests and the static Storybook build. Ran the filter, sidebar, product disclosure, press and tabs stories in Chromium with Playwright using intercepted static files on 5175. Storybook docgen reported a file watcher limit.
- Browser checks used mocked data on 5175. Chromium covered Persian and English at 320, 375, 768 and 1440 for navigation and catalog filters. WebKit covered Persian at 375 and 1440. Checked reduced motion, route animations in Chromium and keyboard disclosure on a mobile viewport. Remaining coverage includes physical touch, VoiceOver, zoom, the full theme matrix and other routes.

## New product dialog — feature/new-product-ux

- DS01, DS04, DS07, UX04–UX07. Simplified the photo controls, grouped optional pricing with currency beside the price, and kept save actions in two rows on phones. The shared create/edit disclosure uses the existing CSS arrow only. Opening the dialog's details scrolls to the first fields.
- Chromium with mocked API responses on 5175 at widths 320, 375, 390, 640, 768 and 1440. Checked RTL and LTR layouts, keyboard disclosure, retained SKU, numeric entry and currency selection. Tested save-and-add-another at 375 and 1440. Live uploads, physical camera and real writes untested.
- Frontend build type check and unit suite passed. Static Storybook built and the dialog and disclosure interactions ran in Chromium. Docgen reported a file watcher limit. The full test-tree type check reports errors in unrelated test files.

## 2026-12-28 — merge: Apple HIG redesign into mvp-1
- Merged `design/apple-hig` (Dec 17: warm-paper/honey-gold tokens, frosted glass sidebar + toolbar, 44px control targets, photo-led dashboard hero, Apple-style nav pills, onboarding checklist, `wide-layout` + `apple-hig` specs) into `mvp-1` on top of the cookie-session line.
- Conflict resolution: kept cookie-session auth everywhere (frontend `useAuth`/client untouched from mvp-1); ported `tests/global-teardown.ts` to the session cookie; i18n strings union-merged (880 keys, no duplicates); Studio page combines the Apple HIG form redesign with mvp-1's generating-state UX (`GeneratingNotice` overlay, `inert`/`aria-busy`, `LoadingButton`); E2E helpers de-raced (`logOutUser` waits for the app's own logout navigation) and the theme-persistence test now uses a dedicated account so it no longer revokes the shared superuser session other parallel specs rely on.
- Verified: backend 253/253 (scratch DB), frontend vitest 127/127, tsc/build/Biome clean, Playwright E2E 64/64 (2 workers, fake providers).

# Progress

MVP1 execution status. Updated at the end of every completed stage.

## 2026-12-27 — Dual Studio & Products redesign (feature/dual-studio-product-workflow)

- Planning stage: branch reconciled with `mvp-1` by merge (content-identical, no conflicts); baseline backend suite 270 passed; prior superseded plan replaced by the approved dual-Studio plan at [superpowers/plans/2026-12-27-dual-studio-product-workflow.md](superpowers/plans/2026-12-27-dual-studio-product-workflow.md). Local user edits preserved uncommitted (`frontend/vite.config.ts` IPv4 dev bind).
- Backend stages 2A–2C implemented: brand-owned standalone originals (`/brands/{id}/images`, gallery sort order, migration `d4f1a2b3c5e7` with backfills), standalone generation without product/profile context (sources pinned and validated at submission, `client_request_id` duplicate protection, history `unassigned` filter), and the unified Library (`GET /brands/{id}/library` plus credit-free attach/detach on `/products/{id}/assets/...`). Generated assets carry their own current product association; request provenance is never rewritten. Backend suite 294 passed, Ruff clean, OpenAPI client regenerated.
- Frontend stages implemented: upload-first Studio (dropzone with drag/device/camera, optional product picker, library picker, compact selected-product card, shared creative controls, duplicate-safe submissions), generation results with raw download, image-only branded exports and credit-free attach/register-as-product actions, standalone-safe source rendering (`ProductImage` brand-scoped, optional product id), Products catalog with list view, prices, generated counts, Studio quick action and dual-action empty state, product details with prominent Studio CTA and attached-asset section, unified Library tab over `/library` with kind/association filters and per-item actions, Studio-derived product registration prefill (`from_image`/`from_asset`). i18n strings added; TS clean; Biome clean; 138 unit tests; 63 Storybook component tests (11 new); production build succeeded.
- Verification in the running app (fake provider backend): full Playwright suite 61/61 passed including four new dual-Studio journeys (zero-product upload→generate→export→register, attach-without-credits, picker workflow switching, and the regression-updated MVP workflow); Persian RTL mobile (320–768 px) shows no horizontal overflow; 18 desktop/mobile screenshots captured and reviewed (empty catalog, grid/list, registration prefill, details, studio states, results, picker, library); no new console errors after fixing a nested-anchor in product cards and an empty-id product query that crashed standalone result pages. Environment notes: the dev `.env` points `AI_PROVIDER=mflux`, so verification ran a fake-provider backend as the testing docs prescribe; iCloud eviction on this 95%-full disk corrupted a git pack mid-session — repaired by grafting objects from a fresh clone of origin, then pushing the branch (`origin/feature/dual-studio-product-workflow` at `06ea457`).

## Products module — MVP1 completion (feature/products-mvp1-completion)

- Registration is minimal: name and category are the only required fields; SKU is assigned automatically (`ZN-NNNNNN`, brand-scoped unique, deterministic sequence) unless the merchant supplies one. Optional jewelry fields (weight, purity, size) collapse under "More details". Forms accept Persian and Latin digits. Draft recovery and last-category memory are scoped per user and brand; duplicate submissions are prevented with a client request identity (same identity + same payload returns the original product; different payload → 409).
- The catalog gained a dedicated lightweight endpoint (`/products/catalog`) with Persian-normalized name/SKU search, category/status/readiness filters, numeric price sorting (grouped by currency), pagination and derived readiness (missing image → ready → processing → review required → approved). No AI and no N+1 image loading. URL-preserved filters, skeletons, filtered-empty state and pagination controls; cards show a readiness badge and a contextual primary action.
- Source photos support multi-select, mobile camera capture, drag-and-drop, per-file upload progress, retry, and duplicate detection (SHA-256 within the product). Photos can be replaced without losing history and retired safely (soft removal keeps historical generation references resolvable; the next photo is promoted when a primary retires). Zoom previews are accessible dialogs.
- Product details reorganized into Overview / Source photos / Generated content tabs with URL-preserved tab state. The content tab lists product-scoped generation history with integrity badges, links into Studio and Content Library, and the manual source-vs-output comparison. Fidelity review is manual by policy: fresh outputs are always `needs_review`, the automatic AI vision judge was removed from the workflow, and failed historical assets remain blocked from approval. Generation is refused for archived products, including retries.
- Data model: product gained `weight_grams`, `metal_purity`, `size`, `sku_normalized` (unique per brand), `creation_request_id`/`creation_request_digest`/`created_by_id` (idempotent registration) and a global `product_sku_seq`; product image gained `content_hash` and `retired_at` with partial unique indexes for one active primary and one active copy per hash per product.
- Verification: backend 270 pytest tests passed (including new catalog, registration, media, integrity-policy and concurrency suites), Ruff clean; frontend production build, type checks and Biome clean, 133 unit tests and 58 Storybook component tests passed; full Chromium suite 60/60 passed against an isolated fake-provider stack (Persian RTL mobile at 360 px, light/dark themes included). Product creation measured at 12 ms median / 15 ms max server-side over ten registrations; fresh-database migration chain verified end-to-end.

| Stage | Scope | Status | Commit |
| --- | --- | --- | --- |
| P0 | Phase 1 — validation, manual review, eligibility | complete | `baab3a1` |
| P1 | Phase 2 — catalog, readiness, archive/restore | complete | `e0be240` |
| P2 | Phase 3 — registration, SKU, photos | complete | `cc5f173` |
| P3 | Phase 4 — creative history, tabs, comparison | complete | `6d931a9` |
| P4 | Phase 5 — QA, docs, verification | complete | (this stage) |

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

## 2026-12-14 — Zarnegar studio and mobile workflow

- Simplified navigation to five destinations. Added a mobile tab bar, right-aligned Persian drawer, expandable settings, compact balance and brand-scoped work area.
- Updated light and dark surfaces, Persian typography, keyboard focus, motion preferences and offline styling. Added today's work, pending review and recent drafts to the dashboard.
- Added photo upload during product creation, five visual style choices, framing controls, credit guidance and a five-step indicator. New generations reference the selected source image. Older requests without a source ID fall back to the product's primary image.
- Added full-screen comparison with linked zoom and an adjustable divider. The approved post and story previews share the PNG renderer with downloads. The comparison does not automatically align subjects across different compositions.
- Added a localized week selector and compact credit activity. Kept private data out of the PWA cache.
- Verified production build and Chromium workflows on a 1440 × 900 desktop and a 360 × 740 touch viewport using a museum ring photo, local PostgreSQL and fake providers. Checked approval, edit and reapproval, both Persian text bands, 1080 × 1350 and 1080 × 1920 PNGs, clipboard, calendar changes, credits, offline fallback and recovery. No live AI fidelity or physical device claim.
- Final verification passed all 58 Chromium tests, including Persian drawer focus, week navigation and responsive widths from 320 to 1280 pixels. Biome and git diff checks passed.

## 2026-12-14 — Forms and inputs consistency (M3 branch)

- Unified all form primitives on the 44px field standard: PasswordInput raised from 36px to h-11 with rounded-lg, and its show/hide toggle now uses logical positioning (inline end) with translated Persian labels ("Show password"/"Hide password") instead of hardcoded English on the physical right edge.
- SelectTrigger default size raised to h-11 with rounded-lg to match inputs; planner's native selects aligned to the same treatment (h-11, rounded-lg). DataTable keeps its compact h-8 control and the brand picker keeps its intentional h-9.
- Added correct autocomplete tokens across auth, account and admin forms: email/name on credential fields, current-password on login and password change, new-password on signup, reset, admin create/edit. Admin dialogs now use PasswordInput (show/hide) instead of plain password inputs.
- Changed account password-change validation mode from onSubmit to onBlur to match every other form; react-hook-form already focuses the first invalid field on submit.
- Removed the unconditional TanStack Query and Router devtools from the root route: their floating toggles intercepted clicks on the fixed mobile bottom navigation (RTL-first item) and the query devtools shipped to production. This fixed a failing Persian mobile i18n test that reproduced on a clean tree.
- Storybook: added stories for the changed primitives — PasswordInput (empty/filled/invalid/disabled + visibility-toggle play), Checkbox (unchecked/checked/disabled/label/toggle), SelectTrigger (unselected/open-and-choose portal play/small). All story tests pass (47).
- Verification: production build green, 47/47 storybook vitest tests, 59/59 Playwright tests (including the previously failing Persian mobile navigation test), and visual check of FA/dark login (RTL toggle, 44px fields) and planner (aligned selects).

## 2026-12-14 — RTL dropdown fix

- Open Select and dropdown panels rendered LTR inside the RTL Persian interface: Radix primitives default to dir="ltr" and stamp it on their portals, overriding the html direction.
- Added @radix-ui/react-direction and wrapped the I18nProvider children with DirectionProvider so every Radix portal (Select, dropdown menus) follows the app direction and flips on language change. Selected 1.2.2 to share one module instance with react-select and react-menu (exact-version pins had split the React context).
- Planner native selects also restyled: browser chevron replaced with the inline-end Material arrow, dark background parity with inputs, and LTR time field.
- Verified: open brand dropdown renders RTL (text right-aligned, checkmark at inline end, trigger chevron flipped), 47/47 storybook tests, 59/59 Chromium tests, production build green.

## 2026-12-14 — Material 3 exposed dropdown

- Rebuilt the Radix Select menu on the M3 "Text field - Select" token set: the open menu is exactly as wide as the field with 4dp corners and level-2 elevation; options are 48dp label-size rows that wrap instead of truncating; the selected option is shown as a surface container row with medium weight and no checkmark; the trailing arrow rotates 180° while open.
- Verified the open dropdown on the brand switcher (RTL, dark): selected brand pinned as the first highlighted row, menu matching field width. 47/47 storybook tests, 59/59 Chromium tests, production build green.

## 2026-12-14 — Sidebar regroup (approved preview)

- Replaced the flat five-item list + collapsible "Settings" with five labelled, task-based groups: Overview (Home), Create (Products, Studio, Models), Content (Library, Calendar), Brand (Brand Profile, Assets, Import), Manage (Team, Account settings, Admin for superusers). Models moved out of Settings into Create; Brand Assets and Import became first-class rail entries instead of steps inside the profile page.
- Collapsed mode keeps every destination: group labels hide and become hairline dividers, tooltips carry the names.
- Group labels render at 11px bold; letter-spacing only on Latin — Persian drops it. Credits meter and its balance moved out of the scrollable nav into the pinned footer above the user row, so they never scroll away.
- Removed the Settings <details> toggle; i18n tests updated to click the always-visible links. Persian strings added for Overview/Manage/Assets/Import; Create and Admin Persian values refined (ساخت، مدیریت کل).
- Verified: 47/47 storybook tests, 59/59 Chromium tests (one admin flake passed on rerun and in the final full run), production build green, visual checks in EN dark and FA dark expanded + collapsed.

## 2026-12-14 — Planner select popup fix

- The planner's two native selects opened OS-drawn popups showing the system blue highlight and checkmark, clashing with the dark gold theme; CSS cannot restyle native popups. Both selects (format and linked content) now use the shared M3 Radix Select, matching the rest of the app: themed field-width popup, container-highlighted selected row, rotating chevron, RTL-aware.
- The empty "Standalone idea" option uses a sentinel value since Radix forbids empty item values; the form value mapping is unchanged.
- Disambiguated the overloaded Persian "Story": the social format reads استوری, and the brand-profile narrative field has its own key (داستان برند).
- Verified: 47/47 storybook tests, 59/59 Chromium tests, production build green, open-dropdown visual check in Persian dark mode shows no system blue.

## 2026-12-14 — RTL form overlap fix

- Padded inputs in RTL forms overflowed their grid cells (SKU, metal type, metal color, stone type rendered 26px wider than their 351px cells and painted over the neighbor). Root cause: MUI CssBaseline's unlayered "* { box-sizing: inherit }" out-cascades Tailwind v4's layered preflight, and a native input's fallback box-sizing is the initial content-box; the win order varied per page load, making the overlap intermittent.
- Added an unlayered border-box rule for input, textarea, select and button in index.css so form controls never depend on cascade order. All advanced product fields now measure exactly their cell width in both directions and themes.
- Replaced the native details/summary triangle with a rotating inline-end chevron and a 44px summary target across products, studio and generation pages, honoring reduced motion.
- Verified: 47/47 storybook tests, 59/59 Chromium tests, production build green, grid tracks and inputs measured in the browser.

## 2026-12-15 — Shared Select form-field sizing and interaction states

- Select triggers defaulted to w-fit, so form-field selects were narrower than adjacent inputs and the popup could extend past the trigger edges. Default is now w-full, matching Input; compact usages (member role w-40, rows-per-page w-[70px], story demos) keep their explicit widths through tailwind-merge, and BrandSwitcher fills via flex-1.
- Added the gold open-state treatment (border-ring + ring-ring/50 + 3px ring on data-[state=open]) so an open select reads as active, matching the focus-visible style.
- The checked option now uses bg-primary/10 (gold-tinted surface) instead of bg-muted, which was nearly invisible against the dark popover; font-medium retained, no checkmark per M3 decision.
- Added a FormFieldWidth story asserting the trigger fills its grid cell to exactly the neighboring input's width.
- Verified: trigger and name input both measure 351px in the RTL form, open ring and gold selection measured via computed styles, light and dark themes captured, 48/48 storybook tests, 59/59 Chromium tests, production build green.

## 2026-12-15 — MVP1 gap analysis

- Audited the codebase against the nine-module MVP1 brief (Brand, Products, Photography, Content, Copywriter, Planner, Library, Dashboard, System), scoring 41 named capabilities from source, migrations and tests: 29 complete, 5 partial, 7 missing — 77% implemented, not yet sellable.
- Key findings: a new brand can reach the Studio without an active profile and fails at generation; the real image adapter sends only the first reference so on-model requests drop the model image; the credit balance is displayed but never enforced at generation or retry; missing AI credentials silently fall back to the fake provider; a queue failure after the queued commit can strand a request that only failed-state retry can restart; product pricing, media deletion, ad copy, AI planning and background removal are absent.
- Recorded the shortest practical roadmap in four phases (reliability and cost control, product-to-export completeness, library/copy/planner, release verification) with acceptance criteria, plus a freeze list for out-of-scope publishing and platform features. Full evidence in docs/MVP1-GAP-ANALYSIS.md.

## 2026-12-15 — Phase 1: reliability and cost control

Phase 1 of docs/MVP1-GAP-ANALYSIS.md, all four objectives complete.

- First-generation onboarding: the Studio page now queries the latest brand profile and, when none is active, replaces the generation form with a guidance card — owners get a direct link to the existing /brand/import setup, content managers get a clear "owner must activate" message. A new workspace can no longer reach an enabled Generate button that fails at the API. Persian translations added.
- Real provider inputs: the OpenAI image adapter now sends every reference image (product source + canonical model reference) as repeated image[] fields instead of dropping all but the first; the adapter test captures the multipart call and asserts both bytes are sent. A configured paid provider without credentials now raises AIProviderError instead of silently falling back to fakes — wired through image generation, text, captions, brand analysis and integrity, with the credential message surfaced in request.error_message, caption errors and analysis errors.
- Queue recovery: create and retry now route enqueue failures through one helper; a queue outage marks the request failed with a retryable message instead of stranding a queued row (and a 500). The helper re-reads the row before deciding the queue failed, so eager in-process failures keep their own error message — caught by the new test.
- Credit enforcement: credit_usage() (completed + queued/processing counts) lives in generations/service.py; creation and retry take a SELECT ... FOR UPDATE lock on the brand row and reject with "You have used all of your studio credits." when used+in_flight >= 100, so concurrent creates serialize and the last credit cannot be double-spent. The credits page now subtracts in-flight jobs from the displayed balance. Paid-rollout call policy recorded in the gap analysis (one credit per completed generation image; previews/analysis/captions/integrity uncharged but credential-gated; no billing built).
- Tests added: last-credit create race (two clients, barrier, exactly one 200 and one 400), in-flight accounting, exhausted-limit create/retry blocks, queue outage retryability, misconfigured-provider loud failure, five-entry-point credential gate, two-reference multipart capture, credits in-flight display.
- Verified: backend 175/175 + ruff clean, Playwright 59/59, Storybook 48/48, production build green. The backend test session wipes the dev superuser (template conftest teardown deletes all User rows; test brands accumulate) — rerun `cd backend && uv run python -m app.initial_data` after pytest before browser work. Not done without approval: minimal paid provider smoke test.

## 2026-12-15 — Phase 2: product-to-export completeness

All four Phase 2 objectives complete.

- Product pricing: optional price_amount (digits, max two decimals) and price_currency (IRT/USD/EUR/AED, default IRT) on products — migration b3f1c2a4d5e6 applied, API create/patch validated, both forms updated, price shown via the existing detail fields. Invalid amounts rejected with 422.
- Background removal and prompted editing: new generation mode "edit" that restyles a brand-owned image — a product image or a previously generated asset — from a user instruction; product detail images get a one-click "Remove background" (fixed transparent-background instruction), generation detail gets "Refine this image" (instruction input) producing a NEW request while the original stays untouched. Edit sources are brand-checked (foreign assets 404); edits require an instruction. The fake provider returns a real RGBA transparent PNG for transparent-background prompts; the real adapter sends the source through images/edits as before.
- Brand-aware export: the approved-draft export now applies the active brand profile — first brand color as an 8% canvas tint, the selected logo drawn in the top band (SVG logos drawn via <img> since bitmaps cannot decode SVG), and the profile typography when the browser actually has faces for it, always falling back to Vazirmatn. Two export bugs fixed on the way: quoted font shorthands (multi-word families broke font loading), and document.fonts.check("serif") reporting true for generic families with zero loaded faces, which aborted branded exports; optional chaining on the profile colors could throw before the profile query resolved.
- Client regenerated from the updated OpenAPI (edit mode, price fields, caption kinds).
- Verified: backend 188/188 + ruff clean, Playwright 59/59, Storybook 48/48, production build green. Transparent-cutout fidelity with the real provider still needs the approved paid smoke test (no credentials available in this environment).

## 2026-12-15 — Phase 3: library, copy and planning

All four Phase 3 objectives complete.

- Media library: the Recent generations gallery now renders real thumbnails via the existing GeneratedImage component (the generation list response carries assets), and unreferenced generated images can be deleted with confirmation — DELETE /brands/{id}/generations/assets/{asset_id} blocks any asset referenced by a content draft, deletes the storage object, and keeps the completed request row so credit history is preserved. Wrong-brand assets 404.
- AI copywriter: the draft page gains Advertising copy (hook/benefit/CTA prompt variant, [Ad]-prefixed fake) and Rewrite (sends the existing caption with an instruction; fake provider returns a "Rewritten:" variant proving transport). Manual-edit protection is unchanged (409 without force).
- Content planner: POST /brands/{id}/planner/suggestions proposes up to three entries — deterministic product-based suggestions on the fake provider, validated JSON from the text model on the real provider, 502 and nothing persisted on invalid output. The planner page shows editable, checkable proposals that are saved one by one through the existing create endpoint only when confirmed.
- Client regenerated from the updated OpenAPI (assets on generation rows, delete endpoint, suggestion fields).
- Verified: backend 191/191 + ruff clean, Playwright 59/59, Storybook 48/48, production build green.

## 2026-12-15 — Phase 4: release check, all phases complete

- Extended the fresh-brand Playwright journey to cover every new capability end to end: price entry and round trip, one-click background removal as an edit generation, refining a completed result into a new generation (original untouched), advertising copy ([Ad] prefix) and rewrite (Rewritten: prefix) in the approved flow, library thumbnails, confirmed deletion of an unreferenced image, and AI planner suggestions saved on confirmation. The Persian mobile RTL journey and all existing suites pass unchanged.
- Verified: backend 191/191 + ruff clean, Storybook 48/48, Playwright 59/59 (extended journey included), production build green, migration applied.
- MVP1 implementation is now 41/41 (100%) of the scored capabilities, verified on the fake provider. The single remaining external gate before selling is the approved minimal paid smoke test of the real AI provider (image quality, two-reference transport, cost) — no credentials are available in this environment, so it was not run.
- Environment note: backend test sessions wipe the dev superuser (template conftest teardown); run `cd backend && uv run python -m app.initial_data` after pytest before any browser work.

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
- Ruling: mvp-1 had no pricing fields yet (they exist on design/m3-expressive); PriceInput integration completed by this merge.
- Shared UI components converted to logical CSS properties (ps/pe/ms/me/text-start) so RTL and LTR both hold.

## Persian localization — Stage 4–5 (AI content language + emails + E2E) — 2026-12-16
- Brand content_language (fa|en): model+migration, owner-only PATCH /brands/{id}, caption prompts and fake provider produce Persian or English independently of each viewer's UI language; client regenerated.
- Emails localized per recipient: Persian/English password-recovery and new-account templates with RTL direction, driven by the user's language.
- Verification: backend pytest 181/181; frontend vitest 67/67; tsc/lint/build clean; Playwright E2E 57/57 (fa + en flows) against the worktree stack (:5174 frontend, :8001 backend, app_persian DB).
- Fixes surfaced by E2E: stable adoptProfile (server profile could revert fresh locale choices), header language switcher persists to server, settings tab slice regression.

## 2026-12-21 — generating states UX for slow image operations

- Reviewed the Studio process against the ui-ux-pro-max guidance (long waits must be explained, stable layout, polite live status). New `GeneratingNotice` (panel + inline) explains the 1–2 minute wait, shows a localized elapsed timer (Persian/Latin digits, hidden from screen readers), an indeterminate gold bar and a `role="status"`/`aria-live="polite"` announcement; reduced-motion respected.
- Studio: while generating, the form card is blurred and capped by the notice overlay and made `inert` + `aria-busy`; Generate button shows a spinner.
- Generation detail: skeleton while loading; queued/processing shows the notice in the result frame instead of a bare `<progress>`; Retry and Create content draft show spinners.
- Refine, model previews and remove-background use spinner buttons; refine and previews add an inline status line with duration expectations.
- Verified live against the real model: overlay appeared with elapsed 0:07 and the refine inline status with 0:06; flow completed normally. Frontend vitest 123/123, build and Biome clean. Persian strings added.

## 2026-12-21 — fixed product-lock prompt for image generation

- `PRODUCT_LOCK_PROMPT` replaces the softer fidelity sentence and is appended last to every generation and edit/refine prompt: the jewelry must stay exactly unchanged (silhouette, proportions, metal color/finish, band, prong count/shape, stone count/size/cut/color, setting, engravings); only background, surface, lighting, shadows and surroundings may change; conflicts resolve in favour of keeping the product.
- mflux rejects `--negative-prompt` for FLUX.2, so the lock lives in the positive prompt only (verified live: ring preserved on a blue silk re-style).
- Backend suite 253/253.

## 2026-12-21 — full Studio process verified in-app with the real FLUX.2 model

- Real end-to-end run (Playwright driving the live app on the dev stack, `AI_PROVIDER=mflux`): login → new brand → brand import → profile activate → product with a real FLUX-generated ring photo → Studio (Luxury preset + fidelity notes) → real generation ~80–90 s (1024×1280) → Refine ("Warm the lighting", real edit) → content draft → caption → submit → approve → post/story export downloads (1080×1350, 1080×1920). All steps passed with no user-facing errors; 2 studio credits consumed.
- Fix surfaced by the run: the fake pixel-diff integrity check marked real restyled outputs as `failed`, blocking approval. Real providers without a vision judge now return `needs_review` with a manual-compare summary (the existing Compare dialog is the human check); fake provider keeps its heuristic.
- Fix surfaced by the run: generation records stored `model=gpt-image-1` under mflux; they now record the model actually called (`flux2-klein-4b` for mflux, `fake` for fake).
- Verified outputs by eye: ring shape, four prongs, split band and stone preserved through generate + refine; backgrounds changed (dark velvet with rim light / warm golden light). Backend suite 250/250.

## 2026-12-21 — local FLUX.2 Klein 4B image model (mflux)
- Ollama route abandoned: Ollama removed its image runner in v0.32.6, so the pulled `x/flux2-klein:4b` could not run; blob deleted.
- Installed mflux (Apple MLX) and the pre-quantized Apache-2.0 FLUX.2 Klein 4B Q4 weights (`mflux-community/flux2-klein-4b-mflux-q4`, 4.6 GB) under `~/.cache/zarnegar-mflux/flux2-klein-4b-q4`; all weight SHA-256s verified against the Hub's LFS digests (HF client downloads kept failing; resumed the two big shards with curl, reused the 1 GB partial).
- New `AI_PROVIDER=mflux`: backend runs `mflux-generate-flux2` (generation) or `mflux-generate-flux2-edit` with source photos staged as `--image-paths`; clear `AIProviderError` messages for missing CLI/weights/failures. `ollama` branch kept for when its runner returns.
- Live-verified: 1024×1024 4-step generation ~34 s (3.6 GB peak), reference edit ~73 s (5.7 GB peak) keeping the ring, prongs and stone while changing the backdrop; end-to-end `generate_image` inside the backend process returns a PNG.
- Tests stay deterministic: conftest pins `AI_PROVIDER=fake`. Backend suite 248/248. Dev `.env` now uses `AI_PROVIDER=mflux` + `MFLUX_MODEL_PATH`; backend restarted.

## 2026-12-20 — auth/cookie-sessions stage 5: cutover cleanup
- Removed the unused JWT access-token code (`create_access_token`, `Token`/`TokenPayload` models); password hashing untouched. The stateless JWT helper remains only for the superuser email-template preview.
- Documented the session model in `docs/api-contracts.md` and `docs/security.md` (cookie flags, timeouts, CSRF rule, verified signup/recovery/email-change, password policy, login throttle).
- Verified: backend suite 234/234 (scratch DB), frontend vitest 119/119, Playwright E2E 60/60, Storybook 48/48, tsc/build/Biome clean.

## 2026-12-20 — auth/cookie-sessions stage 4: frontend on cookie sessions
- The frontend no longer stores or sends any bearer token: axios uses same-origin cookies (Vite `/api` proxy in dev), route guards resolve the session from `/users/me`, and login returns the user JSON.
- Signup is the setup-link flow (token from the invite email, password set after inbox proof); recovery, reset, and the verified email-change flow are wired end to end; the settings page shows a read-only email with a change-request form confirmed by the emailed link.
- Logout revokes the server session and wipes every cached query; a new cross-account spec proves account switching never leaks the previous account's data.
- E2E helpers invite users via the superuser API with the session cookie and extract emailed tokens from Mailpit with content markers; Playwright tuned (15s expects, 60s tests, 2 workers) for the single dev backend.
- Verified: frontend vitest 119/119; full Playwright E2E 60/60; tsc, build, Biome clean.

## 2026-12-19 — auth/cookie-sessions stage 3: email-verified signup + recovery
- Accounts are now created only by consuming a single-use emailed link (self-service signup is gated by `ALLOW_OPEN_SIGNUP=false`, invite-only beta via superuser `POST /users/invites`); the link sets the password and logs the browser in.
- Password recovery and reset use challenge tokens (digest-only storage, atomic single-use consume); reset enforces the new password policy (≥15 chars, rejects bundled 10k common-password list and the email local part) and revokes all sessions.
- Email change requires the current password and a confirmation link to the new address; the old address is notified. `PATCH /users/me` no longer accepts `email`.
- Admin-created account emails no longer contain the password (localized copy updated).
- Login throttling: 5 failed attempts per 15 min per (IP, email) → 429, in-process.
- Verified: full backend suite on scratch DB 234/234; ruff clean on changed files.


## 2026-12-19 — auth/cookie-sessions stage 2: cookie sessions replace bearer tokens

- Login now creates a server-side session (digest-only token in Postgres) and sets `HttpOnly; SameSite=Lax` cookies (`zarnegar_session`, plus readable `zarnegar_csrf`); `Secure` + `__Host-` prefix on https. Bearer tokens are no longer accepted anywhere; login returns the user JSON instead of a JWT.
- New `POST /login/logout` revokes the session server-side; idle 30 min and absolute 12 h enforced from the session row; `POST /login/test-token` unchanged.
- CSRF defense: mutating requests with a cross-origin `Origin` header are rejected 403; same-origin or absent Origin allowed. Deleting a user now revokes their sessions first (FK + revocation correctness).
- Test helpers log in and return per-request `Cookie` headers so existing header-based tests keep per-request identity; one anonymous-request test uses a fresh client.
- Verified: full backend suite on scratch DB 218/218; ruff clean on changed files (2 pre-existing ARG001 warnings in untouched test files remain).


## 2026-12-19 — auth/cookie-sessions stage 1: session + challenge tables

- Added `usersession` (digest-only token, CSRF token, user FK, created/last-seen/expires) and `emailchallenge` (single-use email tokens for signup/invite/reset/email change) with migration `70e76684e3dd`; only token digests are stored, never raw tokens.
- Test teardown clears the new tables; backend suite runs against a disposable `zarnegar_test` database, never the dev database.
- Verified: `pytest tests/models` 4/4 twice (rerun-stable); full suite baseline on scratch DB 166/166 before changes.

## 2026-12-16 — UI/UX polish pass (audit fixes)

- Persian error toasts: backend detail strings now surface in the session language — utils.ts translates known messages through the fa dictionary (reading the persisted language preference; unknown details pass through unchanged, and pydantic "Value error," prefixes are stripped). Added fa translations for the visible API details (credits, generation, edit, caption, validation messages).
- Fixed all Persian UI strings found by an automated t()-key audit: the products count line ("{count} قطعه در کاتالوگ" — previously rendered English on every catalog page), "Open the Studio", "Toggle sidebar", "Danger zone", "Could not load data…", "No name yet", plus missing backend-detail keys. Verified live: products count renders Persian, and a blocked asset deletion now toasts in Persian.
- Dashboard gold bloom refined: the glow-top pseudo-element is clipped inside the card (overflow-hidden), falls off in one smooth gradient, and drops the blur filter — previously a blurred 0.34-alpha ellipse spilled past the rounded corners and read as a smudged blob on desktop and mobile.
- Sidebar account footer no longer clips: the user-menu trigger is width-constrained (min-w-0 + w-full) so the name truncates and the long email ellipsizes instead of painting over the avatar.
- i18n mobile spec pinned deterministically: the account's server-side locale profile overrides localStorage for signed-in users, so the Persian mobile journey now route-intercepts /users/me instead of depending on whichever account the test storage holds (also stops tests flipping the real account's language).
- Note: the Inspicado MCP endpoint returned 503 (temporarily offline) throughout this pass, so reference research was not possible; improvements were derived from the project's own M3 system and audit evidence.
- Verification: production build green, Storybook 48/48, backend 191/191 + ruff clean. Playwright: every spec passes individually and in combined runs (59 specs total); full parallel runs drop a handful of tests only while the machine is at load 40+ from other applications (failures move between specs run-to-run and pass on immediate rerun) — environmental, not app regressions.

## 2026-12-17 — Persian digits follow the interface language

- Numbers are no longer a separate preference: the i18n provider derives digit glyphs from the interface language (Persian digits in Persian, Latin in English), overriding any stored digits preference. The settings panel drops the conflicting digits picker in favor of a short explanation; the stored profile field stays compatible but no longer affects rendering.
- Audited every visible number surface: catalog count and per-product image counts, DataTable pagination (rows shown, page numbers, page-size menu), Studio aspect-ratio chips and generation labels now render Persian digits in Persian via a shared ratio formatter. Credits, dashboard counters, planner dates/times and CreationSteps already used the shared formatters and now follow the rule automatically.
- Wired the existing PriceInput into both product forms: it accepts Persian (۸۴۰۰۰۰۰) and Arabic-Indic digits, stores plain Latin digits (the API contract), and shows a live grouped Toman preview in the interface language — verified live (۸۴۰۰۰۰۰ → stored "8400000", preview «۸٬۴۰۰٬۰۰۰ تومان»).
- Verified live in Persian with a stored Latin preference: catalog, credits (۹۸/۱۰۰), planner (Jalali ۱۴۰۵) and Studio ratios (۱:۱، ۴:۵، ۹:۱۶) render zero Latin digits; English mode renders zero Persian digits. The server-side locale profile still wins over localStorage for signed-in users, so language switches flow through the account as before.
- Tests: i18n provider unit tests rewritten to the language-driven contract (Persian in fa even with a stored latin preference, instant flip on language switch, profile adoption without a digits override); LocaleSettings test asserts the picker is gone and the explanation renders; full vitest 117/117, Storybook 48/48.
- Playwright: full suite 59/59 at three workers. At the default six workers on this shared machine (backend threadpool saturated by parallel eager fake generations), toast/heading assertions occasionally exceed their window — login and items specs now allow 15s for those two spots; the remaining sensitivity is environmental load, with each spec green individually and failures moving between runs.

## 2026-12-17 — Persian digits follow-up sweep

- Re-swept every route (including detail pages: product, model, generation, draft, import detail) with a DOM text-walker in Persian mode; fixed the stragglers the first pass missed: import stats ("{count} پردازش‌شده · {errors} خطا" on both import pages), the brand-profile version badge ("نسخه ۱"), the content-draft profile-version line, and the integrity grayscale-difference measurement (Persian digits inside its bdi). Technical identifiers (prompt version "mvp1", model name "gpt-image-1", SKUs, emails, consent version strings) stay Latin by design.
- Verified: build green, vitest 117/117, Storybook 48/48, Playwright 59/59 (three workers).

## 2026-12-17 — Apple HIG redesign branch (`design/apple-hig`)

- Implemented the approved Apple HIG preview on a separate branch without changing routes, data, tenant isolation, or i18n behavior:
  - Warm-paper light palette (`#f6f5f3`), white cards, ink `#211f1c`, honey-gold primary `#815916`; espresso dark (`#141311`) with `#242320` cards and `#edc784` gold.
  - Arad/Manrope sans headings (no serif headings), 22px cards, pill actions, 14px inputs and select triggers, 16px menus/dialogs, subtle layered shadows, and quiet card elevation.
  - Frosted glass sidebar and sticky toolbar, Apple-style active nav pills, evenly weighted mobile tab bar with glass floating surface, and transparent mobile drawer. Desktop and mobile sidebar navigation fit their containers; reduced-transparency falls back to opaque surfaces.
  - Photo-led dashboard hero with bundled jewelry photograph (Unsplash `photo-1602173574767-37ac01994b2a`), gold-tinted feature panel, white overview cards, credits pill, and refined recent creations grid.
  - Shared controls restyled across Badge, Button, Card, Checkbox, Dialog, DropdownMenu, Input, Select, Skeleton, Tabs, Textarea; product cards, planner day cells, empty states, logo, and MUI theme reconciled.
- Tests added: `frontend/tests/apple-hig.spec.ts` verifies palette, glass chrome, heading weight, hero photo, and dark switch; `AppleTheme.stories.tsx` verifies computed button/card/input styles in Storybook. Existing button color check updated to the new gold token.
- Verified: production build green, Vitest 118/118, Storybook 49/49, Playwright 60/60 with 3 workers (full run); previous full run had one reset-password contention failure that passed immediately in isolation.

## 2026-12-17 — Apple HIG toolbar sizing follow-up

- Top-toolbar controls now share one clear size language: the brand switcher is a 44px-tall select with a wider 234px field (286px max cluster), the add-brand action is a 44×44 outlined circle with a consistent plus icon, and language/theme are matching 44×44 outlined circles with 12px spacing. The 72px glass toolbar uses fully rounded corners on desktop and the sidebar header is aligned to the same 72px height; mobile keeps 44px controls inside the compact header.
- Regression coverage added in `tests/apple-hig.spec.ts` for header height, sidebar alignment, brand field width, and 44px hit areas on add, language, and theme controls.
- Verified: build green, Vitest 118/118, Storybook 49/49, apple-hig Playwright spec passes; final full Playwright rerun 60/60 at two workers (an earlier three-worker run hit the known reset-password contention flake, which passed immediately in isolation).

## 2026-12-17 — Persian default check and header date/time

- Confirmed Persian remains the fallback language for new sessions with no stored preference (initial HTML/lang/dir and i18n provider were already `fa`/RTL/Jalali). Added `tests/default-locale.spec.ts` with fresh browser storage to lock the first-visit `/login` experience to Persian.
- Added `HeaderDateTime` to the desktop toolbar beside the language and appearance controls. It renders the current date and 24-hour time in Tehran time using the selected interface language, calendar (Jalali/Gregorian) and digit rules, updates every 30 seconds, and stays hidden below the `lg` breakpoint to avoid crowding tablet/mobile toolbars.
- Added deterministic Storybook coverage (`HeaderDateTime.stories.tsx`) and toolbar placement/44px size assertions in `apple-hig.spec.ts`.
- Verified: build green, Vitest 119/119 + Storybook 50/50, Playwright 61/61 at three workers (an earlier hot run hit environmental contention in unrelated specs; those specs passed independently and on the final full rerun).

## 2026-12-17 — Wide-screen workspace layout

- Removed the centered `max-w-[1600px]` app shell wrapper so the glass sidebar sits a consistent 20px from the viewport edge and the toolbar spans the full workspace beside it. Main content remains capped at 1220px but aligns to the sidebar-side edge (`me-auto`) with matching 20px desktop gutters, instead of floating centered on wide screens.
- Added `tests/wide-layout.spec.ts` checking 1920px RTL and LTR geometry: sidebar edge inset, toolbar width/alignment, content cap, and alignment with the toolbar's inner edge.
- Verified: build green, Vitest 119/119, Storybook 50/50, Playwright 62/62 at two workers.

## 2026-12-17 — Keep Persian as the default after the English test suite

- English Playwright scenarios no longer leave the shared local account in English: `auth.setup` still switches it for the run, and a new `tests/global-teardown.ts` restores `language: "fa", calendar: "jalali", digits: "persian"` after all specs finish. The fresh-session fallback was already Persian and remains covered by `tests/default-locale.spec.ts`.
- Verified: Playwright 62/62 at two workers, and the live `/users/me` profile reads `fa / jalali / persian` after teardown.

## 2026-12-17 — Content guidance pass

- Dashboard now shows a three-step first-run guide for a brand with no products (brand profile → first product with photo → first generated image), with a clear primary next action and progress; once a product exists the photo-led hero and activity cards return. `ZarnegarOverview` hides empty metric cards while onboarding.
- Products has one first-product action in the empty state, no duplicate header CTA, a Persian empty-state title, and ready/missing-photo badges plus category metadata on catalog cards.
- AI Photography shows an "Add your first product" card when no products exist, explains products without photos with a direct add-photo action, labels the source preview, and rounds the recent-generations panel.
- Brand Profile leads with a summary card (identity, status, color/logo/photography counts, activation blocker and primary Activate action); activation moved out of the header to the summary.
- Content Library cards use the Apple surface style and show a status-aware next action (Continue editing / Review draft / Download content); the empty state CTA uses the shared Button. Draft detail gets a status-aware guidance strip and updated alternative-caption rows.
- Planner shows the selected day's agenda directly under the week strip, opens the entry form on Add entry/Edit, and marks entries Planned or with their draft status. Credits explains available/used/starting balances and reservation policy; Settings previews the selected calendar format; Team explains member role permissions. Added Persian translations for every new string.
- Tests: new `content-guidance.spec.ts` covers the first-run dashboard, single Products action, and on-demand Planner form; `apple-hig.spec.ts` verifies onboarding then creates a product to keep hero coverage.
- Verified: build green, Vitest 119/119, Storybook 50/50, Playwright 63/63 at two workers.

## Sidebar, credit and product catalog controls

- Added a reduced-motion-aware transition for desktop sidebar resizing and moved the current brand's available credits into the toolbar beside the clock. The mobile toolbar shows a compact credit link.
- Reorganized catalog search, sorting, view options and labeled expandable filters while retaining URL-backed filter state. Added Persian strings, component stories and interaction tests.
- Verified the product controls with Chromium and WebKit across Persian and English, light and dark themes, desktop, portrait and landscape viewports. Verified the sidebar transition and reduced-motion setting.

## UI consistency guidelines

Added [Persian UI acceptance rules](design/hig.fa.md) and reviewed baseline tokens and story inventory at bc16966. No runtime changes.

## Design audit

[Rule-by-rule report and open checks](design/audit.fa.md). Extended component stories, bilingual preview and read-only layout regression coverage.

## Design audit follow-up

See [audit round two](design/audit.fa.md) for accessibility fixes, desktop and mobile test results, isolated export verification, and remaining physical-device checks.

## Wide display layout

Centered the whole workspace and aligned its header with fluid content. DS04/DS11 geometry passed in Chromium and WebKit in RTL/LTR with both sidebar states. Checked eight routes at 375, 1920 and 2507 CSS pixels with no document overflow.

### Design audit — sparse content (DS04, DS11)
Dashboard pairs creation with metrics on wide screens. Single-result grids use a centered horizontal card above 560px of card space. Studio pairs input and settings before photo selection. No rule exceptions. Verified Chromium and WebKit at 375, 1920 and 2507 CSS px without page overflow, plus both wide-layout tests. Build, 220 unit tests, Storybook build and 11 changed story tests passed. Screen reader, accessibility automation and live generation were not checked in this pass.

### Settings and wide-screen navigation
Updated settings navigation and panel layout, and anchored the application sidebar at the viewport edge. Applicable rules DS01, DS04, DS07, DS09 and DS11. Chromium and WebKit checked settings tab selection and form visibility at 375 and 1920 CSS pixels, wide sidebar geometry in RTL and LTR, 220 unit tests and 3 changed Storybook stories. Full form submission, assistive technology, and accessibility contrast measurements remain untested in this pass.

### Dashboard Unsplash photo
The established dashboard hero uses a landscape jewelry photo by PRAHANT STUDIO from Unsplash, selected via the Unsplash MCP and tracked through its download endpoint. Attribution links are displayed with the API-required referral parameters. The previous local hero remains an offline fallback. User product and generated images are unchanged. Applicable design rules include DS03, DS07, DS09, DS11 and UX11. Verified actual image loading and offline fallback in Chromium and WebKit at 375 and 1440 CSS pixels, build, Storybook build, 82 unit tests, and Biome checks. Contrast measurements, screen-reader testing, and Storybook browser tests were not completed.

### Login page photography and layout
The login page has its own responsive layout and uses an Unsplash photo by Anastasia Anastasia, selected and download-tracked via the MCP with photographer and Unsplash attribution. Existing local hero image is used when the remote image fails. The signup and recovery layouts remain unchanged. Applied DS01, DS04, DS07, DS09, DS11, DS12 and UX04. Verified form validation, show/hide password and actual login with Chromium and WebKit at 375 and 1440 CSS pixels in both themes, remote image failure fallback, and Persian/English directions at 320, 375 and 1440. Build, 82 unit tests and Storybook build passed. Contrast instrumentation, screen reader, and Storybook browser tests were not completed.

### Dark login photo and dashboard hero
The login photo is now the static Unsplash-licensed dark jewelry image from https://unsplash.com/photos/gold-ring-with-intricate-filigree-4PoyIXmy-58, obtained directly from the Unsplash website under its standard license. No attribution is shown on the login photo. The dashboard retains its existing API-sourced image without text over it. Its required API attribution remains elsewhere on the dashboard and disappears when the local fallback is shown. The dashboard hero uses the existing card and button components with revised hierarchy. Applicable rules DS01, DS04, DS07, DS09, DS11 and UX01. Build, 82 unit tests and Storybook build passed. Chromium and WebKit checked both images and fallback states at 375 and 1440 CSS pixels. Contrast measurement, screen-reader review, and Storybook browser tests remain unverified.

### Product catalog and product detail layout
A single catalog item now occupies the first slot in the same responsive grid as multiple items. The search field has a bounded desktop width. Product detail uses a clear tab indicator, quieter status badges, a narrower single-photo panel, and bounded source-photo cards with full-image containment and zoom. Retired images no longer show the background-removal action. Quality warnings use localized labels with a readable English fallback. Applicable rules DS01, DS04, DS07, DS09, DS11, UX03, UX06 and UX11.

Verified catalog alignment with one and two mocked results in Persian and English at 320, 375, 1440 and 2507 CSS pixels, plus real search, empty results, reset, sort, list and filter controls in Chromium and WebKit. Detail page verified with the existing product photo, Persian and English, both themes at 320, 375 and 1440, tabs, zoom, file selection, and canceling the removal dialog. Gallery states with zero to three mocked images and a retired image were also checked. Build, 82 unit tests, Biome checks and Storybook build passed. Actual photo upload, replace, deletion, background removal, contrast measurement, screen-reader review and Storybook browser tests were not performed.

### New-product dialog redesign
The new-product registration keeps its modal form but its open state is rebuilt: the footer no longer scrolls (it was a second scroll region with four equal buttons), the body is the single scroll region, the photo dropzone became a compact 96px tile beside take-photo so fields rise above the fold, optional financial fields got a "Weight and pricing" group header, "More details" is a styled disclosure with chevron, name/category carry required markers, the name input autofocuses, and the footer shows one primary Save button with secondary Studio and ghost add-another actions; Cancel was removed in favor of the dialog close button. Applicable rules DS01, DS04, DS09, DS11, UX01, UX04, UX07, UX08; product form stories extended (Default, Empty, Invalid, PricingFilled, LongValues, MoreDetailsToggle with play test). Verified: 227 unit tests, 80 changed Storybook stories, tsc, vite build, storybook build, and dual-studio e2e against the feature checkout; no horizontal overflow at 320/375/768/1440 in both themes and the footer stays visible while scrolling. The mvp-workflow studio-picker strict-mode failure, apple-hig timeout, content-guidance count and design-audit reflow failures reproduce identically on unmodified dev and are pre-existing. Untested in this pass: WebKit, the full fa/en x theme x width matrix, screen readers. Local infra note: the untracked feature-checkout vite proxy config now rewrites the request origin to a backend-trusted origin, fixing the CSRF 403 that broke login on port 5175 after the cookie-session change.

### Action loading and micro-feedback
Every async action now acknowledges the press: text buttons use the shared LoadingButton (spinner + aria-busy) with labels unchanged, icon buttons swap to a spinner on the acting row only, confirmation dialogs (library delete, product archive, photo remove) stay open until the mutation settles and close on success, the logout menu item shows pending, and download buttons give brief feedback. Removed rows leave with a new `.anim-out` transition (150 ms, skipped under prefers-reduced-motion) and lists that lacked the existing `.anim` enter animation (assets, library items, planner rows, upload queue) gained it. LocaleSettings locks both selects while saving. Applicable rules DS01, DS09, DS10, DS11, DS12, UX01, UX04, UX08, UX09, UX11. Verified: 230 unit tests (2 new motion tests, 1 new LocaleSettings pending test), tsc, vite build, storybook build, e2e dual-studio 6/6 against the feature checkout with the same pre-existing mvp-workflow strict-mode failure as dev, and browser checks (no horizontal overflow at 1440/375 on ten routes, no page errors, selects disabled during a delayed save, logout aria-busy/spinner during a delayed logout). No shared kit component or story changed, so no story tests were affected. Untested in this pass: WebKit, the full locale/theme/width matrix, VoiceOver.

### MVP1 — Simplified Brand Kit

- `feat/mvp1-simplified-brand-kit` started at `dev`. The single RTL page at `/brand/profile` accepts a name alone. It includes a private PNG/SVG logo, a three-color palette, two bundled font selectors, six photography choices and a local post/story preview. The jewelry comparison sheet was generated for this project with ImageGen and is served as a local WebP.
- No migration is needed. The existing profile JSON, version column and private asset store hold each saved kit. Older profile versions and assets remain available. Exports start with their pinned version. The current kit can be applied to a new local download without a generation.
- Studio accepts a standalone photo. A personal workspace supplies tenant ownership and credit accounting when the user starts without a brand. The visual style is resolved once per request from the Studio override, selected kit or Minimal default. Graphic fields are excluded from the kit photography prompt.
- Verified on isolated PostgreSQL with the fake provider. Backend 305 passed, frontend unit 85 passed, Storybook 156 passed. Two Chromium journeys passed against the built app and FastAPI TestClient via Playwright interception. The local adapter submitted the PNG fixture for the multipart step. Production build, frontend type checks, Ruff and scoped mypy passed. No provider calls are needed for preview.
- [Desktop post](screenshots/brand-kit/kit-1440.png), [mobile form](screenshots/brand-kit/kit-390.png), [mobile story](screenshots/brand-kit/kit-story.png). Browser coverage includes light/dark, RTL, saved edits, style inheritance, and a standalone generation.

### Product archive and recoverable deletion

Products can be archived, moved to a trash view, and restored to their previous active or archived state for 30 days. Deleted products are excluded from the regular catalog and cannot be edited until restored. After the recovery window they are hidden from the trash and restoration is rejected; automatic physical deletion is not implemented. The deadline uses timezone-aware timestamps and access remains brand-scoped.

Verified product API tests on isolated PostgreSQL, frontend type checking, the changed component stories, and a browser journey on the separate 5175 preview. The preview uses its own database, file storage and session cookies; dev is unchanged.

### Dedicated product trash page

The product catalog now links to `/products/trash`; trash is no longer a catalog status filter. Deletion opens the dedicated page, and a deleted product links back to it. The page includes loading, empty, populated, error and paginated states using the existing catalog and shell components. Verified the navigation and restore journey on 5175, direct reload and responsive layouts (375px, 812px landscape, 1440px; light/dark and reduced motion), frontend type checking and six Storybook component tests. Contrast measurements and screen-reader testing were not performed.

### Dedicated product archive page

The catalog now links to `/products/archive`, where archived products can be reviewed and restored. Archiving opens the archive page; archived product details link back to it. Existing archive filtering remains available. Verified frontend type checking, 10 Storybook component tests, and the archive/reload/restore journey at 375px on the isolated 5175 preview. Screen-reader and contrast testing were not performed.

### Product action navigation and confirmations

Normal product creation, deletion and archiving return to the product catalog; creating another and continuing to Studio retain their explicit destinations. Restoring returns to the archive or trash, while edits and image actions stay on the detail page. Deletion and photo removal retain confirmation, archiving is immediate, unsaved product edits warn before leaving, and archive/restore actions offer undo with a current-status check. Trash restoration does not offer undo because re-deletion would restart the original recovery deadline. Added guidance for photo replacement and links to archive/trash in success messages. Verified frontend type checking, six component stories, and isolated 5175 browser journeys for creation, create-another, archive undo, deletion, both restore destinations, edit saving and unsaved-change warnings. Screen-reader review was not performed.

### Trash cards and permanent product deletion

Trash now uses compact cards with recovery time, direct restore, an explicit permanent-delete confirmation, and a link to a readable deleted-product detail. The permanent-delete endpoint accepts only brand members and products already in trash, locks the product against concurrent restoration, removes the product and its dependent content drafts/publishing jobs, and retains brand-owned source and generated images as unassociated library assets. The dialog states these effects. Product, catalog, library, drafts and planner caches are refreshed as appropriate. Automatic permanent deletion at 30 days is still not implemented; the deadline limits recovery.

Verified 12 product API tests against isolated PostgreSQL, frontend type checking, four Storybook tests, and 5175 browser flows for product details, restore, cancel/confirm permanent deletion, archive and recovery using temporary products. Checked the new card in mobile and desktop layouts and confirmed the dev API does not expose the new endpoint. Screen-reader and measured contrast testing were not performed.

### Automatic product-trash retention

The background worker permanently removes products whose 30-day trash recovery window has ended, at worker startup and hourly thereafter. The atomic conditional delete preserves restored products when cleanup and restoration overlap. As with manual permanent deletion, associated content drafts and their publishing jobs are removed, while brand-owned images and generated assets remain in the library. Local previews use an hourly scheduled maintenance job because they do not run the Redis worker. Verified 15 product tests on isolated PostgreSQL, including exact expiry, idempotency, media preservation and concurrent restoration; the scheduled 5175 job also removed a temporary expired product. The previously noted absence of automatic deletion is superseded by this stage.

### Sidebar navigation grouping

Home is ungrouped, products and Studio share a group, models sit alongside brand identity and brand assets, and account settings remain accessible in the user menu on desktop and mobile. The content library and brand asset labels are clarified, and the Studio model selector links to model management. Verified TypeScript and four sidebar Storybook tests, plus the running 5175 service. Full browser and screen-reader review were not performed.

### Sidebar responsive review and brand identity consistency

The brand identity page now uses the shared page header and aligns with the app content grid. Added stories for the mobile drawer and brand form. TypeScript and 12 component stories passed; authenticated browser verification of 5175 is pending sign-in.

### Content library refresh

The content library uses a compact section switcher, a clearer filter panel and more touch-friendly image actions. The all-images filter now reflects the actual combined filter state, and filtered empty results offer a reset while genuinely empty libraries retain the Studio action. Draft cards and status messaging use the shared visual language. Verified TypeScript, production build, six component stories including a mobile layout and the local 5175 HTTP response. Authenticated in-app visual review remains pending sign-in; screen-reader and contrast measurements were not performed.

### Studio image generation v2 — local feature preview

Based on origin/dev 78bc3a9. Reused GenerationRequest, GeneratedAsset, the arq worker, brand snapshot, owner approval and Studio flows. Added a separate optional Kie adapter, admin credit lookup, resumable task polling, versioned customer costs, multiple concepts and final selection, alpha-based preservation, OpenCV checks and optional local DINOv3 verification. No new migration. See [setup and limitations](studio-v2.md).

Verified on isolated PostgreSQL through f2a7b3c9d011. Backend 319 tests passed. Frontend 260 Vitest/Storybook tests passed, including 3 new preview stories. Chromium 8 checks passed including setup, Brand Kit, standalone, product association and second-preview selection. TypeScript and Vite passed with a bundle-size warning. The local 1024px synthetic ring harness took 60.4 ms in one run without DINOv3. This is not a real-jewelry benchmark.

The preview runs fake providers on 5175 with a dedicated local database and socket. Kie calls were mocked, no real balance or paid request. Official model weights and GPU paths, live arq recovery, provider pricing and real jewelry calibration remain unverified. Content Sheet is disabled by default. No production changes.

### GPT Image 2.5 on the feature preview

Kie defaults to GPT Image 2.5 Sunburst. Text and reference-image requests use the documented model names. The unsupported 4:5 aspect ratio is rendered as 3:4 and center-cropped to 4:5. Other providers and previously recorded requests retain their model identifiers. The preview API and its isolated worker use the same configured model. The provider contract and existing generation tests passed (32 tests). No paid GPT Image 2.5 request was submitted during this change, so the live model response remains unverified.

### Single-page photography Studio

The Studio and saved result URLs now share a responsive workspace. Results replace the source canvas, settings stay accessible without a stepper, and recent requests appear below. Comparison, refinement and verification details remain available. Production build, 261 frontend tests and two upload stories passed. Mocked 5175 checks at 390 and 1440 pixels covered entry and processing without horizontal overflow. No paid generation was submitted.

### Guided Studio styles and favorites

Checkpoint c109d1d already contained the previous single-page workspace. On the same feature branch, scene-1 adds six surface recipes with original jewelry-free texture references, plus model, macro and campaign directions. The server validates modes and composes the scene with the brand palette, frame and product constraints. The Kie preview receives the surface sample separately from product or model references. The preserved-product path only asks for the empty plate. Legacy requests without a scene retain the existing prompt path.

Membership favorites are private within each brand. Owners can set a shared default. Recent styles follow the latest 50 brand requests. The product shortcut uses one 4:5 preview at the displayed price and shows the selected model when applicable. The picker uses generated illustrations, not verified samples from the live Kie model.

Migration b6c805d4fc17 applied only to the isolated preview and test databases. OpenAPI client regenerated. Production build, 45 backend tests, 268 frontend tests (including four picker stories), and mocked browser checks at widths 360, 390 and 1440 passed. The 5175 API health check and Studio returned success, and the dedicated worker was running. No paid generation or live image quality benchmark. The complete network-bound workspace needs MSW for a standalone Storybook story.

### Source review and simplified results

Studio checks the selected original before enabling generation. The brand-scoped quality endpoint uses stored findings for new uploads and analyzes older originals when needed. Accepting a warning does not create a generation. Quick generation uses the same check and submits the reviewed image ID. The result view keeps downloads and comparison near the selected preview, with separate publishing, product, refinement and request detail controls.

Verified 56 backend tests in the isolated database, 273 frontend tests including five PhotoNotice stories, and a production build. Mocked browser tests on 5175 covered warning acknowledgement before submission, result controls and widths of 360, 390, 1024 and 1440 pixels. The preview API was restarted and health verified. No live Kie generation or full paid end-to-end run. Network-bound page stories require MSW.

### Gemini photo assessment

Studio and the primary product photo have a free readiness estimate. Resolution and focus contribute 30 points each, lighting and framing 20 each. A short edge below 256 px caps readiness at 49. A separate explicit action sends the selected original through Kie to Gemini 3.6 Flash. The validated Persian assessment includes photography advice, category and style suggestions. The suitability score weights focus and visible detail at 30% each, light and framing at 20% each. Unrecognized jewelry or detail below 30 caps this score at 49. Both scores use 70 as suitable and 50 as improvable. These are initial heuristics, not calibrated probabilities.

Migration ac75043f126b reserves a unique (brand, original SHA-256) before contacting Kie. Reads, concurrent selection and repeat uploads reuse the assessment. Upload failures before model submission allow a manual retry. Uncertain submissions do not automatically resubmit. No Studio generation credits are reserved for analysis. The owner of the Kie account pays the applicable API charges.

Preview migration applied only to studio_v2_preview and a separate test database. Checked API health, protected route, build, 62 backend tests and 277 frontend tests including nine photo notice stories. Mocked browser checks at 360, 390 and 1440 px verified reuse after reload. No paid Gemini request or production model calibration was performed.

### Input photo assessment removed

Studio and product uploads, replacements and generation no longer grade the original or require approval. Removed both assessment endpoints, the Gemini analysis integration, quality badges, source reports and generation feedback about originals. Existing database records remain intact. File decoding, file type, memory limits, duplicate detection, product compositing and generated-output checks remain active.

Verified 59 backend tests, 268 frontend tests, four targeted Storybook checks and production build. Browser simulation at widths 360, 390 and 1440 confirmed direct generation without review calls. The isolated 5175 API and worker restarted with an empty queue. The Studio and health check passed and the removed quality endpoint returned 404. No paid request or database migration.

### Kie account credits in Studio

Superusers see the shared provider balance in the header and Credits page. Brand members receive only service readiness. The provider balance is cached for 30 seconds, with a five-second error cache. Zero or unavailable balance blocks new submissions without reserving brand units. A positive balance does not guarantee sufficient funds for a particular job. Per-brand quotas and resolution prices remain independent.

Verified the account endpoint (zero), 37 backend tests on a separate database, 269 frontend tests, five HeaderCredit stories, frontend build and 5175 health and Studio responses. Mocked zero-balance browser checks passed at 360, 390 and 1440 pixels. No paid generation.

### Zar quotes before image generation

Added model-specific provider rates, server validation of quoted totals and balance checks against the required amount. Studio shows per-image and total Zar before submission. Quick generation, background removal, retries, refinement, shared sheets and final rendering reflect their task costs. Shared balances remain restricted to administrators. No migration or repricing of historical data.

Verified 41 backend tests on a separate database, 270 frontend tests, 9 Storybook checks, production build and 5175 health and Studio. Browser simulation at 360, 390 and 1440 pixels verified 6 to 18 Zar for three images and a disabled submission at zero balance. No paid task.

### Native select spacing

Adjusted native select arrow positioning and text spacing for RTL and LTR. Verified frontend build and four PreviewCount stories.

### Dropdown layout

Removed duplicated Studio cost and improved preview count spacing. Fixed shared select viewport height and constrained menu width to the screen. Frontend build and Storybook dropdown tests passed, including an RTL selection case.

### Preview count select

Replaced the browser-native preview count picker with the shared Select component, improved spacing in advanced settings, and verified the build and interactive stories.

### Brand font selection

Replaced native font selectors with the shared Select component, preserving font previews and read-only behavior. Build and eight BrandKit stories passed.

### Dropdown review and Persian product statuses

Visually reviewed product readiness filter and planner time menus. Translated product readiness statuses into Persian, verified both desktop and mobile preview, frontend build and 12 product stories.

### Studio model selector empty state

Prevented opening an empty model selector while models load or no ready model exists. Visually checked the empty state on 5175 and the product currency, fee and tax menus at desktop and mobile widths. Frontend build and 271 unit tests passed. The ready-model menu could not be checked with real data because this brand has no ready model.

## Smart preview generation — feature/studio-smart-preview-generation

- DS01, DS02, DS04, DS07, DS09, UX01. Shared controls, RTL labels, physical LTR grid coordinates, single-file 3×3 previews and explicit prices. Mobile places the final action above the enlarged crop. The classic workflow remains under advanced settings.
- Reused the worker, product uploads, brand membership, pricing, private storage and generation history. No schema migration. Regenerated the API client. See studio-v2.md for environment, API and the pending manual Kie validation matrix.
- Isolated PostgreSQL with fake providers, 342 backend tests passed. Type checks for the four generation modules passed. Frontend build and 277 frontend tests passed including six targeted Storybook cases. Mocked Chromium on 5175 passed at 375 (upload) and 1440 (selected product photo), checking all nine positions, refresh, more, similar, navigation, final retry, save and download.
- Network-bound pages are covered in Playwright because Storybook has no MSW integration. Physical devices, complete light/dark contrast matrix, VoiceOver and live provider quality, pricing reconciliation and grid precision remain unverified.

## Studio corrections — feature/studio-smart-preview-generation

- DS01, DS04, DS07, UX01. A shared progress panel replaces the empty grid while a request runs. Provider progress is persisted when available. Before the first measurement the display starts at zero. No simulated time-based percentage. The comparison frame tracks the output aspect ratio. Grid spacing is 4px with smaller corners and an inset selection ring. Crop boundaries are unchanged.
- POST /generations/{request_id}/cancel within a brand stops local work for the owner. Unsent calls are released. Calls already handed to the provider retain their charge. No remote cancellation guarantee. Reopening a final uses the existing result or active request for this user, brand, batch and cell. Only explicit new_version asks for another rendition.
- Isolated backend 343 passed. Frontend 280 passed, eight targeted stories, build and five-module mypy passed. Mocked Chromium on 5175 at 375 and 1440 checked cancellation, progress, divider endpoints and free reopening. No paid calls, physical devices or live provider cancellation tests. Connected screens use Playwright since MSW is unavailable in Storybook.

## Cancellation during provider I/O

- Kie generation jobs wait five seconds in ARQ before first execution. Uploads release the database lock. The worker checks ownership of the active attempt under lock immediately before the paid createTask call. Cancelling during upload prevents that call and releases reserved units.
- Polling and downloads release the lock too. Late results cannot overwrite cancellation. After dispatch, cancellation is local only and the submitted charge remains. No documented remote cancel operation found in https://docs.kie.ai/llms.txt or https://docs.kie.ai/market/common/get-task-detail.
- Isolated PostgreSQL, mocked provider. 346 backend tests passed, then 13 focused tests passed including the additional queue delay test. Four modules passed mypy. Mocked 375 and 1440 Chromium flows passed on 5175. No paid request.

## On-model contact sheets

- smart-grid-v2 repeats the category-specific wearing position in each of nine directions and allows anatomical occlusion. Rings use nine hand poses. Similar and final requests prioritize a visible wearer even when a selected reference is product-only.
- Added prompt regression checks for six categories across start, more, similar and final actions. No additional provider calls, image analysis, migration or automatic regeneration. Real image compliance remains unverified.

## Distinct Studio suggestions

- smart-grid-v3 gives each cell its own framing, light and style-specific color. On-model scenes use distinct locations and clothing, with separate hand poses for rings. More suggestions recombine these choices. Similar suggestions keep the core setting while allowing color, pose and light changes. Final reconstruction still uses the chosen crop.
- No additional generation calls. Checked prompt structure across all six styles and all nine variation offsets. Live rendering and perceptual diversity require paid validation.

## Studio generation feedback (DS01, DS02, DS04, DS07, UX01, UX02)

- The waiting view shows the current attempt's elapsed time and queue, preparation, submission, rendering or result preparation stage. Unknown progress uses a moving gold segment with a reduced-motion fallback. Only measured positive percentages appear during upload and generation.
- The existing five-second Kie delay now has a countdown. Cancellation releases the reservation before dispatch. The server rejects late cancellation under lock so a paid result stays available. A brand-scoped header link and in-app notification follow requests when navigating away within the same app session.
- Verified the feature service and API on 5175, production frontend build, 389 isolated backend tests, 285 frontend tests, 11 Storybook cases and mocked Studio flows at 375 and 1440 px. No live paid generation. No schema change.

## Studio source fidelity and immediate submission (UX01, UX02)

- Removed the cancellation endpoint, button, countdown and five-second queue delay. Regenerated the API client. Historical cancelled records remain readable.
- smart-grid-v4 prioritizes the original source across all nine views, further suggestions, similar variations and final renders. Category-specific checks cover the piece's shape, construction and details. The selected thumbnail supplies scene direction only.
- Verified source order and prompts with fake providers, immediate enqueue and absence of cancellation. Backend 390 passed, frontend 285 passed, 11 Storybook cases passed, frontend build and feature health on 5175 succeeded. No paid rendering or live visual comparison.
- Mocked browser flows passed at 375 and 1440 px, including the queue and active generation.

## Multiple product reference photos (DS01, DS02, DS04, UX01, UX02)

- Studio accepts one to five original photos for a single item. The first is the primary and the others can be toggled or promoted. Existing products default to the active primary plus up to four more active originals. New product registration and attachment can reuse the selected standalone originals. Product galleries can still store more than five images.
- The illustrated guide recommends three views and offers category tips. Its indicator counts photos, without trying to classify their angles or quality. No input analysis or new billing step.
- smart-grid-v5 pins the ordered IDs in the request JSON and checks brand, product, retirement and duplicates before pricing. More, similar, final and creative edits use the original views. The selected scene follows all originals. Background-only compositing keeps the existing source pixels. No migration. Regenerated the frontend API client.
- Kie GPT Image 2.5 documents up to 16 input URLs and per-output pricing at https://kie.ai/gpt-image-2-5?model=gpt-image-2-5-sunburst-image-to-image. Tested a six-input request with mocked uploads and submission. No paid production call or live latency/fidelity measurement.
- Passed 393 isolated backend tests, 289 frontend tests, 10 Storybook cases, the frontend build, Ruff, scoped typing of the four changed backend modules and the mocked 375/1440 px Studio flows on 5175. Wider mypy dependency checks report unrelated typing and missing ML imports. Feature API and worker running, health true.

## Daily plans and in-app notifications (DS01, DS02, DS04, DS07, DS11, UX01, UX02)

- Based on origin/dev at 25ece02. Dashboard and Planner share the Saturday-first week, daily cards, overdue list and Quick Plan dialog. Existing AI suggestions remain on Planner.
- Planner entries link to original files, products, reusable results, Smart Preview jobs, selected cells and existing drafts. Saving and continuing require no generation. Paid actions retain the Studio quote and idempotency checks. Only manual confirmation updates an entry's publication timestamp. Approval and integrity are checked again in the transaction.
- Migration ead48cb20817 adds nullable references and personal inbox metadata. Standalone drafts can omit product and profile. Downgrading requires resolving standalone drafts first.
- The inbox derives current events from persistent generation and review records and Tehran schedules. Each membership stores preferences and a bounded read history under a row lock. Up to 30 current notifications are shown, looking back seven days for generation and review events and through yesterday for reminders. Older plans remain in the backlog. Refresh on open, focus and every minute while visible. No out-of-app delivery, scheduler or new dependencies.
- Verified with 397 backend and 293 frontend tests, four Storybook component cases, four mocked Playwright flows at 375 and 1440 pixels, frontend production build, scoped mypy, Ruff and Biome. No paid image requests. Alembic upgrade, downgrade and re-upgrade passed on an isolated database. Alembic check still reports the same six product and product-image index differences reproduced at the base revision. Applied the upgrade only to the feature preview outside test databases.

### Dashboard, calendar and inbox review (DS01, DS02, DS04, DS07, UX01, UX02)

- Prioritized the daily plan and grouped Studio actions and review counts beside it on wide screens. Compact week navigation fits narrow screens and shows counts above three entries. The inbox separates event, subject, action and timestamp. Below 400px credits remain in the drawer to leave space for the brand and bell.
- Production build, 294 unit tests and 10 Storybook component tests passed. Four Chromium flows used mocked data on 5175 in Persian dark mode at 375 and 1280px and English light mode at 320 and 1440px. Checked calendar navigation, card placement, notification bounds, read state and resuming work. No live writes or paid generation. Physical phones and assistive technology remain untested.

### Studio admin balance and toast feedback

- Kie creation and retry use the shared provider balance for authenticated superusers with brand access. Other members and providers retain brand enforcement. Brand activity continues to record all usage. The credits view hides pilot totals for Kie admins.
- Shared Sonner messages use the interface direction, themed status icons, inline controls and reduced motion support. The stack clears mobile navigation up to the tablet breakpoint.
- Passed 97 generation tests against an isolated database, 298 frontend tests, 5 Storybook cases, production build and 6 mocked Chromium checks in Persian and English at 320–1440px. Restarted only the feature API and checked health and Studio on 5175. No paid generation or physical-device test.

### Final photo editing and version history

- Smart Studio keeps the selected grid, cell, original product views and session for each edit. The server checks ownership, brand, completed source, matching cell and price. A manual edit and an AI instruction are mutually exclusive. A separate output is created through the existing generation worker with no migration.
- Manual edits use a local interactive preview and full-source pixel processing in the worker. Cropping reduces pixel dimensions. Browser sharpness and colors can differ slightly from the saved PNG. Manual edits cost zero and skip provider submission and balance checks. AI edits use the final model tariff, with original views followed by the selected version. The product should be compared against its source after generation.
- The result screen groups editing, comparison, library, download and planning actions. Version thumbnails reopen results without generation. Reselecting the same cell still reuses its final.
- Regenerated the client. Passed 399 backend tests on the isolated test database, 303 frontend tests, 11 component cases and 6 mocked Chromium flows including Smart Studio at 375 and 1440px. Build, scoped Ruff and mypy passed. Restarted the isolated API and worker after checking for pending jobs and verified the edit schema on 5175. No paid call, physical phone or live model fidelity test.
