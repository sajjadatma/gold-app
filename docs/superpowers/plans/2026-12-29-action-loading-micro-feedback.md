# Action Loading & Micro-Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every async action acknowledges the press immediately with a pending state, confirm dialogs stay open until the request settles, and removed list rows leave with a 150 ms exit transition — using only the existing kit and no new abstractions.

**Architecture:** Point fixes per file: `LoadingButton` for text buttons, `Loader2` icon swap for icon-only buttons, per-row pending via `mutation.variables` comparison, local `leavingId` state + `exitDelayMs()` for row exit, existing `.anim` utility for row enter, one new CSS keyframe and one tiny helper.

**Tech Stack:** React 19, TanStack Query/Router, shadcn/Radix, Tailwind v4 + tw-animate-css, lucide-react, vitest, Playwright, Storybook.

**Spec:** `docs/superpowers/specs/2026-12-29-action-loading-micro-feedback-design.md`

## Global Constraints

- Text buttons that are pending use `LoadingButton` (`@/components/ui/loading-button`) with its `loading` prop; labels and pending-text swaps stay verbatim (e2e selectors depend on them: `Save product`, `#product-*`, etc.).
- Icon-only buttons keep their `aria-label` and swap their icon for `<Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />` while pending.
- Per-row pending compares `mutation.isPending && mutation.variables === <row id>` (or `mutation.variables?.id === row.id` / `.imageId` for object variables). Never lock sibling rows.
- No new dependencies, no shared wrapper/hook abstraction, no backend/API changes.
- Motion: only the existing `--e-enter`/150 ms convention. `.anim` and the new `.anim-out` live inside the existing `@media (prefers-reduced-motion: no-preference)` block so reduced-motion users get the final state immediately; `exitDelayMs()` returns 0 under `prefers-reduced-motion: reduce`.
- Exit pattern: `leavingId` state is set only in `onSuccess`, the row gets `anim-out` (plus `pointer-events-none`), wait `exitDelayMs()`, then invalidate queries and clear `leavingId`. On error nothing is marked leaving.
- Every task ends with `bunx tsc -p tsconfig.build.json --noEmit` from `frontend/` and a commit.
- HIG rules: DS01, DS09, DS10, DS11, DS12, UX01, UX04, UX08, UX09, UX11.

## Review Focus

- **Double activation while pending** — a second click must not fire a duplicate request. Pinned by the Task 2 vitest (`selects disabled while pending`) and the kit `LoadingButton` disabled behavior used everywhere else.
- **Confirm dialog closing before the request settles** — content delete (Task 4) and product archive (Task 7) only close in `onSuccess`; on error the dialog stays open. Verified in each task's browser step.
- **Reduced-motion users get immediate removal** — `exitDelayMs()` returns 0 for `prefers-reduced-motion: reduce`. Pinned by Task 1's vitest.
- **Per-row pending must not lock siblings** — verified by code review + browser check in Tasks 5 and 6 (only the acting row spins/disables).
- **Failed removal leaves no ghost row** — `leavingId` is set only in `onSuccess`; verified by browser check in Tasks 4–6.

---

### Task 1: Exit animation utility + `exitDelayMs` helper

**Files:**
- Create: `frontend/src/lib/motion.ts`
- Create: `frontend/src/lib/motion.test.ts`
- Modify: `frontend/src/index.css` (inside `@media (prefers-reduced-motion: no-preference)` block around line 502-519, and next to `@keyframes atelier-fade-up`)

**Interfaces:**
- Produces: `EXIT_ANIM_MS = 150` and `exitDelayMs(): number` from `@/lib/motion` — returns `0` when `window.matchMedia("(prefers-reduced-motion: reduce)").matches`, else `150`.
- Produces: CSS class `.anim-out` (fade + 4 px fall, 150 ms, `forwards`, `pointer-events: none`).

- [ ] **Step 1: Write the failing test** `frontend/src/lib/motion.test.ts`

```ts
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { EXIT_ANIM_MS, exitDelayMs } from "./motion"

afterEach(() => vi.restoreAllMocks())

describe("exitDelayMs", () => {
  it("returns the exit animation duration when motion is allowed", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query }))
    expect(exitDelayMs()).toBe(EXIT_ANIM_MS)
  })
  it("returns 0 when the user prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), media: query }))
    expect(exitDelayMs()).toBe(0)
  })
})
```

- [ ] **Step 2: Run it and confirm it fails** — `cd frontend && bunx vitest run src/lib/motion.test.ts` → fails on missing module.

- [ ] **Step 3: Implement `frontend/src/lib/motion.ts`**

```ts
export const EXIT_ANIM_MS = 150

export function exitDelayMs(): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : EXIT_ANIM_MS
}
```

- [ ] **Step 4: Run the test** — `bunx vitest run src/lib/motion.test.ts` → PASS.

- [ ] **Step 5: Add the CSS** in `frontend/src/index.css`:
  - inside the existing `@media (prefers-reduced-motion: no-preference)` block after `.anim-d4`:
    ```css
    .anim-out {
      animation: atelier-fade-out 0.15s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
      pointer-events: none;
    }
    ```
  - after `@keyframes atelier-fade-up`:
    ```css
    @keyframes atelier-fade-out {
      to {
        opacity: 0;
        transform: translateY(4px);
      }
    }
    ```
  Because `.anim-out` sits inside the `no-preference` query, reduced-motion users see the row disappear immediately (the `exitDelayMs()` 0 matches).

- [ ] **Step 6: Verify** — `bunx tsc -p tsconfig.build.json --noEmit` and `bun run build` succeed.

- [ ] **Step 7: Commit** — `git add frontend/src/lib/motion.ts frontend/src/lib/motion.test.ts frontend/src/index.css && git commit -m "feat(ui): add reduced-motion aware row exit animation utility"`

---

### Task 2: Lock LocaleSettings selects while saving (TDD)

**Files:**
- Modify: `frontend/src/components/UserSettings/LocaleSettings.tsx`
- Modify: `frontend/src/components/UserSettings/LocaleSettings.test.tsx`

**Interfaces:**
- Consumes: existing `mutation.isPending` of the file's `useMutation`.
- Produces: nothing new.

- [ ] **Step 1: Add the failing test** in `LocaleSettings.test.tsx`:

```tsx
it("locks both selects while a preferences save is pending", async () => {
  let resolveSave: (value: unknown) => void = () => {}
  updateUserMe.mockReturnValue(new Promise((resolve) => { resolveSave = resolve }))
  renderPanel()
  await pickComboboxValue(/language|زبان/i, "English")
  const language = screen.getByRole("combobox", { name: /language|زبان/i }) as HTMLButtonElement
  const calendar = screen.getByRole("combobox", { name: /calendar|تقویم/i }) as HTMLButtonElement
  expect(language.disabled).toBe(true)
  expect(calendar.disabled).toBe(true)
  await act(async () => { resolveSave({ data: {} }) })
  await waitFor(() => expect(language.disabled).toBe(false))
  expect(calendar.disabled).toBe(false)
})
```
Import `act` from `@testing-library/react` at the top of the test file.

- [ ] **Step 2: Run it and confirm it fails** — `bunx vitest run src/components/UserSettings/LocaleSettings.test.tsx` → the disabled assertions fail.

- [ ] **Step 3: Implement** in `LocaleSettings.tsx`: add `disabled={mutation.isPending}` to both `<SelectTrigger id="locale-language">` and the calendar `<SelectTrigger>`.

- [ ] **Step 4: Run the test file** → all 4 tests PASS.

- [ ] **Step 5: Verify** — `bunx tsc -p tsconfig.build.json --noEmit`.

- [ ] **Step 6: Commit** — `git add frontend/src/components/UserSettings/LocaleSettings.tsx frontend/src/components/UserSettings/LocaleSettings.test.tsx && git commit -m "feat(settings): lock locale selects while saving"`

---

### Task 3: Logout pending in the account menu

**Files:**
- Modify: `frontend/src/components/Sidebar/User.tsx`

**Interfaces:**
- Consumes: `logout()` from `useAuth` (returns a promise).
- Produces: nothing exported.

- [ ] **Step 1:** Import `useState` from `react` and `Loader2` from `lucide-react`; add `const [loggingOut, setLoggingOut] = useState(false)` inside `User`.
- [ ] **Step 2:** On the `Log out` `DropdownMenuItem`: add `disabled={loggingOut}`, `aria-busy={loggingOut}`, and change the handler to `e.preventDefault(); if (loggingOut) return; setLoggingOut(true); void logout()`. Render `{loggingOut ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" />}`. Keep the `Log out` label and `data-testid` attributes unchanged.
- [ ] **Step 3: Verify** — `bunx tsc -p tsconfig.build.json --noEmit` and `bun run build`. (Radix menus are not unit-tested in jsdom here; browser check happens in Task 13.)
- [ ] **Step 4: Commit** — `git add frontend/src/components/Sidebar/User.tsx && git commit -m "feat(sidebar): show pending state while logging out"`

---

### Task 4: Library delete dialog stays open while pending + row exit

**Files:**
- Modify: `frontend/src/routes/_layout/content/index.tsx`

**Interfaces:**
- Consumes: `exitDelayMs` from `@/lib/motion`; mutations `retireOriginal`/`removeGenerated` (both `mutationFn: (id: string) => ...`); existing `deleteTarget` state (declared before the mutations at line ~164).
- Produces: `leavingId` state local to the library component.

- [ ] **Step 1:** Add `const [leavingId, setLeavingId] = useState<string | null>(null)` beside `deleteTarget`. Add a module-level helper `const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))`.
- [ ] **Step 2:** Change both mutations' `onSuccess` to `async (_data, id) => { setDeleteTarget(null); setLeavingId(id); await wait(exitDelayMs()); await queryClient.invalidateQueries({ queryKey: ["library", brand?.id] }); setLeavingId(null); showSuccessToast(t("Image deleted")) }`.
- [ ] **Step 3:** In the delete dialog, make the confirm button `<LoadingButton variant="destructive" loading={retireOriginal.isPending || removeGenerated.isPending} onClick={() => { if (!deleteTarget) return; if (deleteTarget.kind === "original") retireOriginal.mutate(deleteTarget.id); else removeGenerated.mutate(deleteTarget.id) }}>` with the unchanged `{t("Delete image")}` label, and `disabled={retireOriginal.isPending || removeGenerated.isPending}` on the Cancel button. Remove the old `setDeleteTarget(null)` from the click handler.
- [ ] **Step 4:** On the library grid item `<li>` (around line 280): className becomes `` `overflow-hidden rounded-xl border border-border bg-card ${leavingId === item.id ? "anim-out" : "anim"}` `` (adds the missing enter animation too).
- [ ] **Step 5:** Import `LoadingButton` and `exitDelayMs`. Verify `bunx tsc -p tsconfig.build.json --noEmit`.
- [ ] **Step 6: Commit** — `git add frontend/src/routes/_layout/content/index.tsx && git commit -m "feat(library): keep delete dialog open while pending and animate removed rows"`

---

### Task 5: Assets archive per-row pending + exit + download pending + enter

**Files:**
- Modify: `frontend/src/routes/_layout/brand/assets.tsx`

**Interfaces:**
- Consumes: `archive` mutation (`mutationFn: (assetId: string) => ...`), `exitDelayMs`, `downloadPrivateFile` from `@/lib/privateFiles`, existing `showSuccessToast`/`showErrorToast` (add `showErrorToast` if not destructured).
- Produces: local `leavingId`, `downloadingId` state.

- [ ] **Step 1:** Add `leavingId`, `downloadingId` state + the same `wait` helper. Change `archive.onSuccess` to `async (_data, assetId) => { setLeavingId(assetId); await wait(exitDelayMs()); await queryClient.invalidateQueries({ queryKey: ["assets", brand?.id] }); setLeavingId(null); showSuccessToast(t("Asset removed from active use")) }`.
- [ ] **Step 2:** Grid item `<div key={asset.id}>`: className `` `overflow-hidden rounded-lg border ${leavingId === asset.id ? "anim-out" : "anim"}` ``.
- [ ] **Step 3:** Archive icon button: `const archiving = archive.isPending && archive.variables === asset.id` → `disabled={archiving}` and icon swap `{archiving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" />}`, `aria-label` unchanged.
- [ ] **Step 4:** Download icon button: `onClick={async () => { setDownloadingId(asset.id); try { await downloadPrivateFile(...) } catch { showErrorToast(t("Could not create the download.")) } finally { setDownloadingId(null) } }}`, `disabled={downloadingId === asset.id}`, icon swap to `Loader2` while downloading.
- [ ] **Step 5:** Imports: `Loader2`, `useState`, `exitDelayMs`, `LoadingButton` not needed here. Verify tsc.
- [ ] **Step 6: Commit** — `git add frontend/src/routes/_layout/brand/assets.tsx && git commit -m "feat(assets): per-row archive pending, exit animation and download feedback"`

---

### Task 6: Team add/update/remove pending + row exit

**Files:**
- Modify: `frontend/src/routes/_layout/team.tsx`

**Interfaces:**
- Consumes: `removeMutation` (`mutationFn: (membershipId: string)`), `updateMutation` (`variables: { membershipId, role }`), `AddMemberDialog`'s internal `mutation`, `exitDelayMs`.
- Produces: `leavingId` state.

- [ ] **Step 1:** In `AddMemberDialog`, replace the submit `Button` with `<LoadingButton type="submit" loading={mutation.isPending} disabled={... existing condition ...}>` keeping the label swap `{mutation.isPending ? t("Adding...") : t("Add member")}`.
- [ ] **Step 2:** Role `Select`: change `disabled={updateMutation.isPending}` to `disabled={updateMutation.isPending && updateMutation.variables?.membershipId === member.id}`.
- [ ] **Step 3:** Add `leavingId` state + `wait` helper; change `removeMutation.onSuccess` to `async (_data, membershipId) => { setLeavingId(membershipId); await wait(exitDelayMs()); await refresh(); setLeavingId(null); showSuccessToast(t("Member removed")) }`.
- [ ] **Step 4:** Remove icon button: `const removing = removeMutation.isPending && removeMutation.variables === member.id` → `disabled={removing}`, icon swap to `Loader2`; keep `aria-label`.
- [ ] **Step 5:** Member `<li>` className: prefix `` `${leavingId === member.id ? "anim-out pointer-events-none" : "anim"} ` `` to the existing class list and only set `style={{ animationDelay: ... }}` when not leaving.
- [ ] **Step 6:** Imports (`useState` if missing, `Loader2`, `LoadingButton`, `exitDelayMs`). Verify tsc. **Commit** — `git add frontend/src/routes/_layout/team.tsx && git commit -m "feat(team): per-row pending and removal feedback for members"`

---

### Task 7: Product detail dialogs + button loading states

**Files:**
- Modify: `frontend/src/routes/_layout/products/$id.tsx`

**Interfaces:**
- Consumes: existing mutations `save`, `upload`, `setPrimary` (`mutationFn: (imageId: string)`), `retire` (`mutationFn: (imageId: string)`), `replace` (`variables: { imageId, file }`), `archive` (no args), `restore`; existing state `archiveOpen`, `confirmRemoveId`.
- Produces: nothing new.

- [ ] **Step 1 (archive dialog):** In `archive.onSuccess` add `setArchiveOpen(false)`. Confirm button → `<LoadingButton variant="destructive" loading={archive.isPending} onClick={() => archive.mutate()}>{t("Archive")}</LoadingButton>` (no close in onClick). Cancel button: `disabled={archive.isPending}`.
- [ ] **Step 2 (retire dialog):** Confirm `Button` → `LoadingButton variant="destructive" loading={retire.isPending}` keeping `onClick` and `{t("Remove")}`; Cancel `disabled={retire.isPending}`.
- [ ] **Step 3:** `Save product` and `Upload` buttons → `LoadingButton loading={save.isPending}` / `loading={upload.isPending}` with their existing label swaps unchanged. `Restore` → `LoadingButton loading={restore.isPending}`.
- [ ] **Step 4:** `setPrimary` icon button: when `setPrimary.isPending && setPrimary.variables === image.id`, disable and swap its icon for `Loader2`.
- [ ] **Step 5:** Replace-photo label: `const replacingThis = replace.isPending && replace.variables?.imageId === image.id`; when true render `<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t("Uploading...")}` and ignore the input change (`if (replacingThis) return`), else keep `{t("Replace")}`.
- [ ] **Step 6:** Import `LoadingButton`; verify tsc. **Commit** — `git add frontend/src/routes/_layout/products/$id.tsx && git commit -m "feat(products): pending states for detail dialogs, photo actions and replace"`

---

### Task 8: Content detail actions → `LoadingButton`

**Files:**
- Modify: `frontend/src/routes/_layout/content/$id.tsx`

**Interfaces:**
- Consumes: mutations `save`, `generate` (`variables: { force, kind, instruction? }`), `approve`, `reject`, `submit`, `exportImage` (`variables: format`).
- Produces: nothing new.

- [ ] **Step 1:** `Save draft` → `LoadingButton loading={save.isPending}` (keep text swap). `Submit for approval` → `LoadingButton loading={submit.isPending}` (keep label).
- [ ] **Step 2:** Three `generate` buttons → `LoadingButton` with per-button loading: caption `generate.isPending && generate.variables?.kind === "post" && !generate.variables?.instruction`, ad `generate.isPending && generate.variables?.kind === "ad"`, rewrite `generate.isPending && Boolean(generate.variables?.instruction)`. Hide each leading icon while its loading condition is true so only the kit spinner shows; keep label swaps.
- [ ] **Step 3:** `Approve` and `Reject` → `LoadingButton loading={approve.isPending}` / `loading={reject.isPending}`; hide their `CheckCircle2` / `XCircle` icons while pending; keep existing disabled conditions and the reject `window.confirm` flow.
- [ ] **Step 4:** Export buttons → `LoadingButton loading={exportImage.isPending && exportImage.variables === format}` keeping the `{exportImage.isPending && ... ? t("Preparing download...") : t(...)}` label swap.
- [ ] **Step 5:** Import `LoadingButton`; verify tsc. **Commit** — `git add frontend/src/routes/_layout/content/$id.tsx && git commit -m "feat(content): unify draft actions on LoadingButton"`

---

### Task 9: Planner actions → `LoadingButton` + list enter animation

**Files:**
- Modify: `frontend/src/routes/_layout/planner.tsx`

**Interfaces:**
- Consumes: mutations `suggest`, `saveSuggestions`, `save`, `remove` (`variables: PlannerPublic`).
- Produces: nothing new.

- [ ] **Step 1:** `Suggest` → `LoadingButton loading={suggest.isPending}` (keep text swap and disabled conditions); `Save suggestions` → `LoadingButton loading={saveSuggestions.isPending}`; form submit `save` → `LoadingButton loading={save.isPending}` (keep label swaps).
- [ ] **Step 2:** Entry-row `Remove` button → `LoadingButton` `size="sm" variant="ghost"` with `loading={remove.isPending && remove.variables?.id === row.id}` and the existing `disabled={save.isPending || remove.isPending}` and confirm flow.
- [ ] **Step 3:** Add `anim` to the entry-row `<li>` and suggestion `<li>` classNames if not already present.
- [ ] **Step 4:** Import `LoadingButton`; verify tsc. **Commit** — `git add frontend/src/routes/_layout/planner.tsx && git commit -m "feat(planner): unify actions on LoadingButton and animate list rows"`

---

### Task 10: Remaining pages and dialogs → `LoadingButton` + imports download

**Files:**
- Modify: `frontend/src/components/Brand/CreateBrandDialog.tsx`
- Modify: `frontend/src/routes/_layout/models/new.tsx`
- Modify: `frontend/src/routes/_layout/brand/profile.tsx`
- Modify: `frontend/src/routes/_layout/brand/imports.$id.tsx`
- Modify: `frontend/src/routes/_layout/models/$id.tsx`

**Interfaces:**
- Consumes: each file's existing mutation `isPending`; `exitDelayMs` not needed here; `downloadPrivateFile` in imports.$id.
- Produces: `downloadingId` state in imports.$id.

- [ ] **Step 1:** `CreateBrandDialog.tsx`: `Create brand` → `LoadingButton loading={mutation.isPending}` (keep label swap). `models/new.tsx`: `Create model` → `LoadingButton loading={mutation.isPending}` (keep swap).
- [ ] **Step 2:** `brand/profile.tsx`: `Save changes` → `LoadingButton loading={save.isPending}`; `Activate` → `LoadingButton loading={activate.isPending}` (keep both swaps).
- [ ] **Step 3:** `brand/imports.$id.tsx`: `Analyze` → `LoadingButton loading={analyze.isPending}` (keep swap); asset download icon button gets `downloadingId` state, async onClick with `showErrorToast(t("Could not create the download."))` on failure, `Loader2` icon swap, `disabled`.
- [ ] **Step 4:** `models/$id.tsx`: `Set default` → `LoadingButton loading={makeDefault.isPending}`; `Upload reference` → `LoadingButton loading={upload.isPending}` hiding its `Upload` icon while loading (keep swap); `Record consent` → `LoadingButton loading={consent.isPending}`. `ReferenceImage` (same file, line ~43): add optional `pending?: boolean` prop; caller passes `pending={canonical.isPending && canonical.variables === reference.id}` (replacing `disabled={canonical.isPending}`); inside, `disabled={disabled || pending}`, `aria-busy={pending}`, and a centered `<Loader2 className="absolute inset-0 m-auto h-5 w-5 animate-spin" aria-hidden="true" />` over the image (`relative` on the aspect div) while pending.
- [ ] **Step 5:** Verify tsc. **Commit** — `git add frontend/src/components/Brand/CreateBrandDialog.tsx frontend/src/routes/_layout/models/new.tsx frontend/src/routes/_layout/brand/profile.tsx frontend/src/routes/_layout/brand/imports.\$id.tsx frontend/src/routes/_layout/models/\$id.tsx && git commit -m "feat(products): unify remaining async buttons on LoadingButton"`

---

### Task 11: Generation asset download pending

**Files:**
- Modify: `frontend/src/routes/_layout/studio/generations/$id.tsx`

**Interfaces:**
- Consumes: `downloadPrivateFile` (already imported), existing error toast `t("Could not create the download.")`.
- Produces: `downloadingId` state.

- [ ] **Step 1:** Add `downloadingId` state; wrap the asset download button's `downloadPrivateFile` call in `try/catch/finally`, disable the button and swap its download icon for `Loader2` while `downloadingId === asset.id`.
- [ ] **Step 2:** Verify tsc. **Commit** — `git add frontend/src/routes/_layout/studio/generations/\$id.tsx && git commit -m "feat(studio): pending feedback for generation asset downloads"`

---

### Task 12: Upload queue rows enter animation

**Files:**
- Modify: `frontend/src/components/Products/usePhotoUploadQueue.tsx`

**Interfaces:**
- Consumes: existing `.anim` CSS utility only.
- Produces: nothing new.

- [ ] **Step 1:** Add `anim` to the queue `<li>` className (`"anim flex items-center gap-3 rounded-xl border border-border bg-card p-2"`).
- [ ] **Step 2:** Verify tsc + `bun run build`. **Commit** — `git add frontend/src/components/Products/usePhotoUploadQueue.tsx && git commit -m "feat(uploads): animate upload queue rows in"`

---

### Task 13: Verification, merge, progress

**Files:**
- Modify (on `dev` after merge): `docs/progress.md`

- [ ] **Step 1:** From `frontend/`: `bun run test:unit` (expect 229/229: 227 + 2 new), `bunx tsc -p tsconfig.build.json --noEmit`, `bun run build`, `bun run build-storybook`, `npx storybook tools test run --changed`.
- [ ] **Step 2:** e2e on 5175 with dev env (`set -a; source /Users/sajad/Documents/Tasks/Projects/gold/.zarnegar-local/dev/.env; set +a; PLAYWRIGHT_BASE_URL=http://localhost:5175 bunx playwright test tests/dual-studio.spec.ts tests/mvp-workflow.spec.ts`) — compare any failure against 5174 (unmodified dev) before attributing it.
- [ ] **Step 3:** Browser spot-check on 5175 (Playwright script like the modal QA): library delete dialog stays open while pending; archived asset row fades out; logout menu item shows spinner; team remove row spins only the acting row; no horizontal overflow.
- [ ] **Step 4:** Health check 5173/5174/5175 (200 each).
- [ ] **Step 5:** Push branch `git push -u origin feature/action-micro-feedback`; merge into `dev` with `merge --no-ff -m "merge: action loading and micro-feedback (feature/action-micro-feedback) into dev"`; push `dev`.
- [ ] **Step 6:** Append the progress entry to `docs/progress.md` on `dev` (changes, HIG rule IDs, evidence, untested: WebKit/full matrix/VoiceOver), commit `docs: record action loading and micro-feedback stage`, push `dev`.
