# Zarnegar Dual Studio & Products Redesign — Implementation Plan

Supersedes the earlier planning revision of this file (superseded plan was removed
from the working tree before this rewrite; its audit findings remain incorporated
below). Approved by the product brief “Zarnegar — Dual Studio Workflow & Products
Redesign” §§0–17.

**Goal:** A signed-in brand member with zero products can upload one photo, generate,
refine and export it. Selecting a product adds saved specifications, references and
history to the same workspace.

**Architecture:** Approach A — extend the existing `ProductImage` and
`GenerationRequest`/`GeneratedAsset` records. Product association becomes an optional
organizational layer on top of brand-owned assets; generation provenance (what was
submitted, with which source and product context) is pinned at submission and never
rewritten. Serve the Library from the existing records; keep drafts and approval flow
untouched.

**Tech Stack:** FastAPI, SQLModel, PostgreSQL/Alembic, private storage, one arq worker,
React 19, TanStack Router/Query, generated OpenAPI client, Storybook, pytest,
Playwright.

## Baseline (verified)

- Branch `feature/dual-studio-product-workflow`; `mvp-1` ancestry reconciled by merge
  (content-identical, no conflicts); baseline backend suite 270 passed.
- Working-tree user edits preserved uncommitted (`frontend/vite.config.ts` IPv4 bind).
- Mandatory product coupling lives in: `generations/{models,schemas,api,service}.py`,
  `products/models.py` (`ProductImage.product_id` NOT NULL), Studio route product
  gating, content drafts (require `product_id`), and title-dependent export.
- Reusable from `feature/products-mvp1-completion`: normalized catalog search/filters,
  readiness, archive/restore, minimal registration + auto SKU, upload recovery,
  creative history, comparison view, manual fidelity review.

## Global constraints

- One editor, one provider path, one worker, one credit policy. No placeholder or
  hidden products. No new AI features; AI limited to image generation.
- Persian-first RTL, existing tokens, desktop/tablet/mobile, localized digits.
- Tenant isolation validated on the backend for every new or changed route.
- `bash scripts/generate-client.sh` after each API contract change.
- Per stage: failing test → run → implement → run green → scoped diff → commit →
  update `docs/progress.md`. Never weaken or delete existing tests.

## Stage 2A — Brand-owned standalone reference images

- Migration `d4f1a2b3c5e7` (down `c7d1e5f9a2b4`): `productimage.brand_id` NOT NULL
  (backfill from product), `productimage.product_id` nullable, `sort_order` int
  backfilled; `generationrequest.product_id` nullable with ON DELETE SET NULL (was
  CASCADE); `generationrequest.brand_profile_id` nullable; `generationrequest.
  client_request_id` nullable indexed; `generatedasset.product_id` nullable indexed
  (SET NULL) as the current association, independent of request provenance.
- `POST /brands/{brand_id}/images` standalone upload (reuses validate/quality/hash).
- `GET /brands/{brand_id}/images/{image_id}/download` brand-scoped serving.
- Brand-scoped duplicate check for standalone uploads; product uploads unchanged.

## Stage 2B — Generation pipeline without mandatory product/profile

- `GenerationCreate.product_id` optional; standalone requires `source_image_id`
  (brand-owned, not retired). Product flow unchanged (ownership + active status +
  active profile + image checks).
- Standalone without an active brand profile: allowed with neutral prompt defaults;
  product-based generation still requires the active profile.
- Sources pinned at submission into `parameters_json` (existing) and validated against
  brand ownership; `_pick_source_image` replaced by direct brand-scoped resolution.
- `build_prompt`/`build_edit_prompt` accept optional product/profile; never invent
  product specs; PRODUCT_LOCK unchanged and always last.
- `run_generation`: missing product/profile no longer fails; archived-product rule
  still applies when a product context exists. Retry revalidates only what the
  request actually used.
- Duplicate protection: `client_request_id` — same brand + same identity returns the
  original request (QUEUED/PROCESSING/COMPLETED), never a second job or charge.
- `read_generations` learns `include_unassigned` so standalone history is listable.

## Stage 2C — Association (attach/detach) without regeneration or credits

- `POST /brands/{brand_id}/products/{product_id}/assets/attach` body
  `{original_image_ids?, generated_asset_ids?}`: sets `product_id` on brand-owned
  rows; idempotent (same product → no-op), identical-hash originals deduped against
  the target product, cross-brand → 404, never consumes credits, never copies files.
- `DELETE .../assets/{kind}/{asset_id}` detach → `product_id = NULL`; provenance and
  files untouched; drafts unaffected.
- Studio/Library “create product from image” composes existing
  `POST /products` + `attach` (no new endpoint, no regeneration).
- Association backfill migration for historical generated assets
  (`generatedasset.product_id` from request context).
- `GenerationPublic.product_id`/`brand_profile_id` become optional; asset public
  schema exposes `product_id`; regenerate client.

## Stage 3 — Products module redesign (frontend)

- Catalog: grid default (2/3/4 cols by breakpoint), compact list, header with count +
  CTA + search + filters + sort + view switcher; filter/sort/view preserved across
  navigation; required states (empty/loading/no-results/error/missing-photo).
- Registration: shared `ProductForm` for create/edit with three save actions
  (save / save-and-next / save-and-open-Studio), context-aware return, unsaved-change
  guard, multi-image management (upload, primary, reorder via sort_order, remove,
  retry).
- Details: gallery-first workspace with media sections (originals / generated /
  exports where persisted), info panel, prominent Studio CTA, safe delete flows.
- Storybook stories adjacent to every changed component; `npx storybook tools test
  run --changed`.

## Stage 4 — Studio as independent workspace

- Upload-first initial state (drag-drop / device / camera / Library pick), secondary
  “انتخاب از محصولات” product picker (drawer/sheet with search, category filter,
  recent, add-new).
- Draft states: empty / standalone / product-selected; compact selected-product
  component; switching preserves compatible settings and clears source-specific
  state; in-flight jobs keep their original source context.
- Shared creative controls; standalone generation without product metadata;
  product flow loads saved specs; results with compare/download/refine/variations/
  export; optional secondary actions (ثبت به‌عنوان محصول / اتصال به محصول) that never
  block export.
- Image-only export (optional product text) in `lib/contentExport.ts`; standalone
  export requires no draft and no product.
- Refresh recovery via `?generation=` deep link to the running/last request.

## Stage 5 — Library integration

- `GET /brands/{brand_id}/assets` (`kind`, association, product filters, pagination)
  feeding the Library route; drafts section preserved unchanged.
- Create-product-from-image and attach-to-product from Library with explicit
  confirmation; detachment where safe.
- Export/download/refine actions for both asset kinds.

## Stage 6 — QA and delivery

- Backend pytest, ruff; frontend vitest, Storybook tests, Playwright journeys
  (zero-product journey first), production build; regenerate client; RTL + mobile
  screenshot review (18 scenarios); no console errors; migration verified against
  populated data.
- Do not merge into `main`; deliver with changed-file list, migration summary, API
  changes, test results, screenshots, limitations, risks, commit hash.

## Review focus (pinned behaviors)

1. New brand, no products, no active profile → upload + standalone generation + export
   succeed (2B tests).
2. Source photo replaced/retired while a job waits → job uses the submitted source
   (pinned at submission; retirement never breaks historical jobs).
3. Retry after lost response with the same `client_request_id` → one request, one
   charge (2B tests).
4. Cross-brand attach/read/download attempts → 404, never leaked (library tests).
5. Archived product with history → history intact; generation against it fails with
   restore guidance (existing + updated tests).
