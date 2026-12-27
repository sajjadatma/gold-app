# Zarnegar Dual Studio & Products Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task in one session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed-in brand member with zero products can upload one photo, generate, refine and export it. Selecting a product adds saved specifications, references and history to the same workspace.

**Architecture:** Extend the existing source image and generation records. Keep the product used at submission immutable and track later organization per asset. Serve Library from existing records, retaining the draft and approval workflow.

**Tech Stack:** FastAPI, SQLModel, PostgreSQL/Alembic, private storage, one arq worker, React 19, TanStack Router/Query, generated OpenAPI client, Storybook, pytest, Playwright.

**Spec:** User brief “Zarnegar — Dual Studio Workflow & Products Redesign” §§0–17. Repository constraints: `docs/architecture.md`, `docs/security.md`, `docs/api-contracts.md`, `docs/testing.md`, `AGENTS.md`.

## Global constraints

- Work on `feature/dual-studio-product-workflow`. No changes or merges to `main`. Preserve local edits. Reconcile `mvp-1` ancestry before application work.
- One editor, provider path, worker and credit policy. No placeholder products, new AI tasks, provider calls in tests, infrastructure changes or commercial subsystems.
- Persian-first RTL, existing tokens, desktop/tablet/mobile, localized digits and money, keyboard and touch parity. Before UI edits run `/component-docs` and `/write-stories` per AGENTS.md; locate project skills if absent. Add adjacent stories for each changed component. Run `npx storybook tools test run --changed` in `frontend`.
- Use an isolated test database, fake providers and private test storage. No destructive downgrade, production operations or real credentials. Regenerate via `bash scripts/generate-client.sh` after API changes.
- For each task add its failing test first, run the indicated suite to confirm the expected failure, implement, rerun to green, inspect the scoped diff and commit. At each gate update `docs/progress.md` with evidence. Stop on a failing gate. Keep integration into shared branches separate from feature work.

## Review focus

1. A new brand has no active profile: direct upload and image export still work (2B, 4B).
2. The primary photo changes while a job waits: comparison uses the submitted photo (2B).
3. A user retries after losing the server response: one job, charge, registration and set of links (2B–C).
4. A late upload or poll completes after switching brand or source: it cannot replace the current preview (4A).
5. A historical edit depends on an image marked for deletion: keep the bytes and lineage accessible (2C, 5).

## 1. Audit and gap analysis

Baseline: `feature/products-mvp1-completion` at `1b24f27` includes five Products commits after `6fdb702`. Local `mvp-1` at `f945ad8` has ten merge commits absent from this history but its tree equals `6fdb702`. `git merge-tree --write-tree HEAD mvp-1` matched the feature tree before documentation edits.

| Area | Current behavior and file location | Required change |
|---|---|---|
| Sources | `backend/app/modules/products/models.py`: `ProductImage` derives tenancy from a mandatory product; unique storage key, hash and retirement already exist. | Give originals explicit brand ownership and allow unassigned originals. Reuse validation, storage, retirement and authenticated reads. |
| Generation | `generations/{models,schemas,api,service}.py`: required product and active profile; some source IDs live in JSON. Worker chooses a primary when omitted. Retry, edit and prompts assume a product. | Resolve and pin sources at submission. Make Quick independent of both prerequisites. Preserve active-product, consent, review, model and credit checks. |
| Products | `products/{catalog,service,normalization}.py`, `frontend/src/components/Products/` and `routes/_layout/products/`: normalized catalog, readiness, archive recovery, minimal registration, automatic SKU, upload recovery, history and comparison exist. | Adapt these features for a grid/list catalog, ordered gallery, shared form and media workspace. |
| Studio | `routes/_layout/studio/index.tsx` uses product/source search params, loads products and gates controls on activation. `studio/generations/$id.tsx` reads a product and sends its ID on refine. | Upload first, lazy product picker, shared settings, source-safe polling and productless results. |
| Library | `routes/_layout/content/index.tsx` lists drafts. `content/models.py` requires a product. `content/api.py` copies the generation product into a draft. | List originals and outputs directly; preserve drafts separately. Guard product-only draft actions at both API and UI boundaries. |
| Export | `frontend/src/lib/contentExport.ts` renders Post and Story PNGs client-side with a product title. `content/$id.tsx` gates draft export on approval. Authenticated source/result download already exists. | Add image-only export in Studio and Library. Preserve approval for draft copy and publishing. No persisted export collection or custom format is evidenced here. |

**Approach:** Reuse `ProductImage` as the single stored original, with one optional catalog owner. A separate upload table would duplicate upload, retirement and comparison paths. For generated results, keep a mutable catalog product on each asset; changing a generation's product would rewrite history and attach unselected siblings. MVP assumption: one current product per asset. Reject conflicting assignments and require explicit removal before reassignment. Original provenance stays with the request.

**First-run decision:** Allow a neutral empty profile only for standalone requests when no active profile exists; never create or activate a profile. Preserve the existing linked-generation activation requirement and test. Keep owner approval mandatory for content. An image-only PNG cannot include draft copy or grant approval. If policy requires approval for raw creative exports too, resolve that before 4B.

- [x] Trace upload, generation, edit, retry, Library, draft, download and catalog dependencies; identify reusable work.
- [x] Create requested branch and check merge compatibility without changing existing work.
- [ ] Before code, confirm the base still matches, merge `mvp-1` into the feature branch if still needed, and record baseline tests and running-app failures for the two journeys. Leave unrelated changes unstaged.

## 2. Backend and data

Paths below are relative to `backend/app/modules/` and `backend/tests/api/`. All URLs are under `/api/v1/brands/{brand_id}` with membership and existing role checks.

### 2A. Original ownership and migration

- [ ] Add `test_standalone_reference_lifecycle` to `test_product_media.py`: upload → private download returns identical bytes, product count unchanged, other brand 404, invalid/oversize payload rejected. Include legacy retired images.
- [ ] In `products/models.py` and a new revision under `backend/app/alembic/versions/`, add indexed `ProductImage.brand_id`, backfill via Product, verify zero unmatched rows then enforce non-null. Allow null `product_id`, add stable `sort_order`, preserve primary and historical keys. Replace destructive product cascades for preserved media/history with restrictive FKs; use archive.
- [ ] Make `GenerationRequest.product_id` and `brand_profile_id` nullable. Add nullable indexed `GeneratedAsset.product_id` for current organization, backfill from generation. Add nullable request identity and digest with brand/creator-scoped uniqueness. Preserve legacy null identities. Record source IDs in existing parameters. Never infer missing historical originals from today's primary.
- [ ] Extend `products/{api,schemas,service}.py`: `POST /references` (multipart file → image metadata with ID), `GET /references/{id}/download`, `DELETE /references/{id}` (retire). Reuse product file checks, limits and private keys. Clean failed writes. Do not expose storage keys. Audit every parent-based lookup, including edit sources.
- [ ] Run `uv run alembic upgrade head` on disposable empty and populated pre-change databases. Compare row counts, media IDs, keys, retirement, drafts and approvals. Verify rollback on fixtures without new rows; refuse destructive downgrade once standalone records exist. Run `uv run pytest tests/api/test_product_media.py`.

### 2B. Shared generation contract

- [ ] In `test_generations.py` add `test_quick_generate_edit_retry_without_profile`, `test_pinned_source_survives_primary_change`, `test_concurrent_generation_identity` and `test_foreign_or_mismatched_source_rejected`. Assert one queue dispatch and one credit for identical submissions; two intentional requests get distinct IDs subject to quota.
- [ ] In `generations/{schemas,api}.py` accept optional `product_id`, optional `client_request_id`; expose nullable product/profile in responses. Quick: `{"source_image_id":"<owned-original>","mode":"studio"}`. Linked: preserve existing product-only input by resolving its usable primary at submit. Edit: require `source_asset_id` and instruction, validate parent and original lineage. Reject ambiguous, missing, retired, blocked, foreign and mismatched inputs. Retain archived-product protections and existing model consent rules.
- [ ] Serialize quota check and reservation per brand inside the transaction. Replay the original request on identical key and payload before credit checks; return 409 on changed input. Commit before dispatch. Guard retry and worker status transitions against concurrent claims. Check failure/retry credit totals using existing `credit_usage`.
- [ ] In `generations/service.py` persist resolved source and a small visual snapshot at submission. Reuse `run_generation`, `build_prompt`, `build_edit_prompt`, product-lock text and manual fidelity review. Use only supplied visual facts; exclude price, SKU and private notes. Never fall back to another photo. On retirement or archive follow current safety policy and report failure explicitly. Save output product from the queued request. Keep past results accessible.
- [ ] Guard `content/api.py` and draft consumers against missing product/profile before writes. Return a clear validation error for unsupported draft creation. Preserve linked draft contracts. Run `uv run pytest tests/api/test_generations.py tests/api/test_content.py` and verify queued execution via `backend/app/workers/tasks.py` with fake storage/provider.

### 2C. Association, catalog and Library reads

- [ ] Add `test_media_associations.py`: select one of two outputs, repeat attach, replay create, cross-brand mixed batch, concurrent competing products and retired source. Assert atomic rejection, unchanged source/request IDs, sibling untouched, primary unchanged, zero extra bytes/jobs/credits. Assert safe deletion for edit ancestors and approved assets.
- [ ] Implement `PUT /products/{product_id}/media` in `products/api.py` with `{reference_ids: UUID[], generated_asset_ids: UUID[]}` → refreshed product detail. Add the same optional selections to registration and its idempotency digest. In `products/service.py` lock and validate the full selection in deterministic order, then link in one transaction. Same link succeeds; different owner or duplicate content conflicts explicitly. Existing primary wins. Never turn a generated result into an original. Support unlink for later organizational links where no draft or protected dependency prevents it.
- [ ] In `generations/api.py` and `products/catalog.py` distinguish immutable generation history from currently linked outputs. Filter at asset level to avoid exposing unselected siblings. Guard deletion against queued input, edit descendants, linked media, drafts and approval records. Preserve credit accounting and historical comparisons.
- [ ] Add paginated `GET /media?kind=original|generated&association=linked|standalone&product_id=…` in `generations/{api,schemas,service}.py` returning `{data,count}` with kind, ID, current product, original source, request ID, dimensions and time. Scope both query branches before counting; stable time/ID ordering. Use private downloads. Keep drafts on their existing endpoint.
- [ ] Extend `products/{models,schemas,catalog,service}.py` and migration for missing stone color, dimensions, additional specifications and private notes, existing category enum plus bangle, anklet and half-set, ordered image updates, color/generated filters, counts and recent sorts. Test normalized Persian/Latin names and codes, pagination and bounded queries in `test_product_catalog.py` and `test_product_registration.py`.
- [ ] Gate: `uv run pytest tests/api` and `uv run ruff check app tests` from `backend`; regenerate client, inspect API diff, update `docs/{data-model,api-contracts}.md`. Fix nullable consumers in Studio, content and history before `bun run build` in `frontend`. No type casts hiding missing IDs.

## 3. Products redesign

Frontend paths relative to `frontend/src/`. Add tests to `frontend/tests/dual-studio.spec.ts` and retain `frontend/tests/mvp-workflow.spec.ts`.

### 3A. Catalog

- [ ] Write `catalog remembers filters and scroll`: open a filtered result from page two, go back and assert view, query, sorting and viewport. Include zero products, no matches, loading, error, missing source, failed and pending jobs.
- [ ] Redesign `routes/_layout/products/index.tsx`, `components/Products/{ProductCard,ProductFilters,ProductReadiness,ProductImage}.tsx`; add `ProductList.tsx`. Compact محصولات/count/افزودن محصول toolbar; default contained square photography, name and SKU first, category, optional weight/price, generated count, separate Studio and overflow actions. Use real links and buttons without nested interactive elements. List adds updated date and collapses on mobile. Preserve archive/restore.
- [ ] Store filters, view and pagination in validated route search. Restore scroll after data resolves. Lazy-load sized thumbnails; avoid full catalog image fetches. Empty actions: افزودن اولین محصول and ورود به استودیو. Verify keyboard and touch actions.

### 3B. Registration and details

- [ ] Write `save twice then edit and open studio`: verify no generation on save, clean next form, draft recovery, save without photo, failed upload retry, reorder, primary selection, and historical comparison after replacement.
- [ ] Reuse `components/Products/ProductForm.tsx` in `routes/_layout/products/{new,$id}.tsx` and Studio/Library. Extract existing upload controls into `components/Products/ReferenceUploader.tsx`. Accept existing IDs separately from new files. Require only name/category. Keep automatic SKU, optional sections, category-specific sizes, numeric validation and unsaved-change protection. Preserve created ID on partial upload failure. Implement save, save-next and save-to-Studio plus context return.
- [ ] Redesign `$id.tsx` and `ProductCreativeHistory.tsx`: gallery first, details alongside on desktop, prominent تولید عکس در استودیو, edit/archive, original and generated media with history, comparison, refine, variations and download. Show persisted exports only if supported. A missing photo directs users to add one before generation.
- [ ] Gate: `bunx playwright test tests/dual-studio.spec.ts --grep 'catalog|save twice'`, changed stories and production build. Review screenshots 1–6 before proceeding.

## 4. Independent Studio

### 4A. Entry and switching

- [ ] Write `switch source during upload and generation`: simulate late A → B → direct responses, refresh a queued request, switch brand and verify no stale preview, metadata or result. Test direct links, image replacement, retry, removed and archived products.
- [ ] In `routes/_layout/studio/index.tsx` use one discriminated source state: empty, direct with image ID, or product with product ID and optional image ID. Keep compatible creative settings independently. Key queries by brand/source and polls by request ID. Cancel stale work where possible; ignore late responses. Confirm discard of unsaved input. Persist only validated identifiers for restoration.
- [ ] Place آپلود عکس first with drop/device/camera and Library reuse. Place انتخاب از محصولات alongside. Add `components/Products/ProductPicker.tsx` using catalog search, category, recent additions, thumbnails, SKU and registration return. Show compact selected product, source chooser, view/change/detach and direct upload. Detach changes the draft only. No hidden reuse of previous product data.
- [ ] Keep one settings panel for supported modes, scene, lighting, background, composition, model, ratio, style notes and brand settings. Map to existing provider inputs. Disable only for missing required source/settings, pending submission or applicable authorization/credit checks.

### 4B. Results and immediate export

- [ ] Write `zero products first photo to PNG` and `two linked jobs keep distinct histories`. Assert no product POST, zero products after refine and export, successful private download, correct Post/Story dimensions and no empty title space. Verify approved draft and rejected unapproved draft flows separately.
- [ ] Adapt `routes/_layout/studio/generations/$id.tsx`, `components/Generations/ExportPreview.tsx` and `lib/contentExport.ts`. Load source by persisted ID, skip missing product queries, preserve parent for refine/variation, support generate again, compare, retry, download and return to product. Render all outputs. Use image-only canvas with optional authorized branding, no fabricated title, fonts/logo fallback. Keep 1080×1350 and 1080×1920. Preserve `isApprovedForDownload` for drafts.
- [ ] Gate: `bunx playwright test tests/dual-studio.spec.ts --grep 'switch source|first photo|linked jobs'`, changed stories and build. Review screenshots 7–12 and 17. Verify manual review, no new AI calls and no product dialog before download.

## 5. Library and conversion

- [ ] Write `attach selected outputs without charging` and `create from refined image`: verify original and chosen results only, unchanged credits, refresh, double submit, conflicting link and cancel. Confirm Library shows results before any draft exists.
- [ ] Adapt `routes/_layout/content/{index,$id}.tsx`, `components/Products/ProductCreativeHistory.tsx` and Studio results. Add shared `components/Products/AttachMediaDialog.tsx` with selection preview, explicit original choice, picker or prefilled form, confirmation and context return. Show ثبت به‌عنوان محصول جدید and اتصال به محصول موجود as secondary actions. Never reupload or regenerate. Invalidate brand-scoped catalog, history, detail and media queries.
- [ ] Library defaults to all images; support linked/unlinked, originals/generated and specific product. Preserve existing drafts, approval, publishing and brand export navigation. Offer preview, download, refine, reuse, export, history and safe removal per capability. Keep local PNG downloads distinct from persisted media.
- [ ] Gate: `bunx playwright test tests/dual-studio.spec.ts tests/mvp-workflow.spec.ts`, changed stories and build. Review screenshots 13–16; confirm no duplicate storage objects or provider calls.

## 6. Release verification and evidence

- [ ] Run `uv run pytest` and `uv run ruff check app tests` in `backend`; `bun run test:unit`, `bun run build`, `npx storybook tools test run` and `bunx playwright test` in `frontend`. Record baseline failures separately. Verify fake provider configuration and run both eager and real queued paths against isolated data.
- [ ] In the running app repeat both primary journeys and both conversion journeys. Capture screenshots under `docs/qa/dual-studio/`: 01 empty, 02 grid, 03 list, 04 add, 05 edit, 06 detail, 07 initial, 08 upload, 09 picker, 10 selected, 11 standalone results, 12 linked results, 13 create, 14 attach, 15 standalone Library, 16 linked Library, 17 productless export, 18 mobile series. Cover 390, 768 and 1440 px widths.
- [ ] Inspect screenshots and downloaded PNGs manually. Check Persian RTL, mixed SKU/digits, currency, jewelry cropping, focus return, keyboard, contrast, touch, overflow, skeletons, slow connections, private thumbnail request volume and console errors. Fix and recapture affected states.
- [ ] Record before/after journeys, file diff from baseline, migrations, API/client changes, screenshots, automated and manual results, risks, branch and commit in delivery report. No completion claim until both journeys pass. No merge to `main`.
