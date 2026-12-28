# Action loading & micro-feedback — design

Date: 2026-12-29
Branch: `feature/action-micro-feedback` (cut from `dev`)
Status: awaiting approval before implementation

## Intent and why

Every async action in the app should acknowledge the press immediately, show
pending until the server settles, and leave the following transition calm and
legible. Today many actions give no feedback (silent save, dialog closing
before the request finishes) or use one-off patterns (text swap only, no
spinner), and lists snap items in and out with no transition.

Scope of feedback chosen by the owner: **subtle micro-feedback only** — short
transitions, loading/disabled states, smooth list item enter/exit. No
celebration scenes or page transitions.

## Goals

- Every async button shows pending clearly: spinner + disabled + `aria-busy`,
  using the existing kit `LoadingButton` where possible (DS01).
- Confirmation dialogs (delete/archive) stay open while the mutation is
  pending; close on success; stay open with the existing toast on error.
- Row/icon actions show pending on that row only — never a global lock.
- List items enter and leave with a ~150 ms micro transition that respects
  `prefers-reduced-motion` (DS10).
- Download icon buttons give a brief pending state while the file is fetched.
- Existing copy/labels stay intact (e2e selectors and wording tests rely on
  them; pending text swaps already in place are preserved).

## Non-goals

- No success/celebration animations, no page transitions.
- No new dependencies, no generic `AsyncAction` wrapper or hook abstraction.
- No API/backend changes, no redesign, no new pages.
- No changes to the kit components' API (`LoadingButton` is used as-is).

## Approaches considered

1. **Point fixes with the existing kit (picked).** Use `LoadingButton`, the
   existing `Loader2` icon swap for icon-only buttons, the existing CSS
   convention (`.chip-in` / `.rise-in` + reduced-motion block) for one small
   enter/exit utility, and local per-row pending state. Small diffs per file,
   no new shared abstraction.
2. Shared `AsyncAction` hook/component and migrate all 54 mutations — rejected
   (new infrastructure, wide churn, against "no overengineering").
3. CSS-only polish — rejected (does not fix the silent actions).

## Changes

### A. Actions with no feedback today

| File | Action | Change |
|---|---|---|
| `components/UserSettings/LocaleSettings.tsx` | language / calendar change | disable both selects while `isPending` (prevents overlapping saves); existing toast feedback stays |
| `routes/_layout/brand/assets.tsx` | archive asset | per-row pending on the archive icon (Loader2 swap + disabled); row leaves with `.row-out` after success |
| `routes/_layout/content/index.tsx` | delete image dialog | dialog stays open while pending; confirm button uses `LoadingButton`; closes on success only; row leaves with `.row-out` |
| `routes/_layout/team.tsx` | remove member | per-row pending on the remove icon (Loader2 + disabled); row leaves with `.row-out` |
| `components/Sidebar/User.tsx` | log out menu item | local `loggingOut` state: item disabled + Loader2 while `logout()` runs |
| `routes/_layout/products/$id.tsx` | archive dialog | keep dialog open while pending; confirm button `LoadingButton`; close in `onSuccess`; cancel disabled while pending |
| `routes/_layout/products/$id.tsx` | replace photo | "Replace" label shows Loader2 + pending text and ignores clicks while `replace.isPending` for that image |

### B. Unify to `LoadingButton` (spinner + `aria-busy`), labels unchanged

Plain `Button` + `disabled={x.isPending}` (+ text swap where it exists) →
`LoadingButton loading={x.isPending}` on:

- `components/Brand/CreateBrandDialog.tsx` (Create brand)
- `routes/_layout/models/new.tsx` (Create model)
- `routes/_layout/team.tsx` (Add member); update-role button keeps disabled-only (icon button gets Loader2)
- `routes/_layout/brand/profile.tsx` (Save changes, Activate)
- `routes/_layout/brand/imports.$id.tsx` (Analyze brand)
- `routes/_layout/content/$id.tsx` (Save draft, Generate buttons, Submit for approval, Approve, Reject, Export) — Approve/Reject/Submit currently disabled-only: add spinner
- `routes/_layout/planner.tsx` (Suggest, Save suggestions, Save, Remove)
- `routes/_layout/products/$id.tsx` (Save product, Upload, Restore, Remove/retire confirm)
- `routes/_layout/models/$id.tsx` (remaining non-LoadingButton actions: upload, canonical, consent, make default)

### C. Row/icon pending pattern

Icon-only buttons (set primary photo, restore, retire, team role update,
assets archive, team remove) swap their icon for `Loader2` with
`animate-spin` and `disabled` while that specific row's mutation is pending
(variables comparison), keeping the `aria-label` unchanged.

### D. List enter/exit micro transition

- `src/index.css`: add `.row-in` (fade + 4px rise, 150 ms, `var(--e-enter)`)
  and `.row-out` (fade + 4px fall, 150 ms, forwards). Add both to the
  `prefers-reduced-motion` block (DS10).
- Enter: apply `row-in` to list item wrappers of the lists touched here —
  products grid/list, assets grid, content drafts/list, team members, planner
  entries and suggestions, upload queue rows, generations ledger rows.
- Exit: for the removal flows in section A, keep a per-list `leavingId`
  state; on success add `row-out`, then invalidate/remove after 150 ms
  (or immediately under reduced motion).

### E. Download icon buttons

`brand/assets.tsx`, `brand/imports.$id.tsx`, `studio/generations/$id.tsx`
(asset download): local `downloadingId` state; icon swaps to Loader2 and the
button is disabled while `downloadPrivateFile` runs.

## Calls left to the builder (defaults chosen)

- Icon-only buttons do not use `LoadingButton` (it prepends a spinner before
  children); they swap the icon instead.
- Pending durations use the existing motion tokens (`--d-base` / 150 ms),
  matching DS10.
- "Save and add another", upload queue and studio flows already have correct
  loading states; verified only.
- Screen-reader announcements rely on `aria-busy` from `LoadingButton` and
  existing `aria-live` regions; no new live regions are added.

## Verification

- `bun run test:unit`, `tsc -p tsconfig.build.json --noEmit`, `bun run build`,
  `bun run build-storybook`, `npx storybook tools test run --changed`.
- e2e on the feature checkout (5175): `dual-studio.spec.ts` and the product
  creation flow; compare any failure against unmodified dev (5174) before
  attributing it.
- Manual spot-check: delete-dialog pending, list row exit, logout pending.
- HIG rule IDs covered: DS01, DS09, DS10, DS11, DS12, UX01, UX04, UX08, UX09,
  UX11. Untested in this pass: WebKit, full locale/theme/width matrix,
  VoiceOver.
