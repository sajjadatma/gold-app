# SDD ledger — plan: docs/superpowers/plans/2026-12-16-persian-localization.md

Workspace: worktree persian-localization, branch persian-localization from origin/mvp-1 (d195f9f)
Baseline: backend `uv run pytest -q` → 166 passed. Frontend `bun run build` → OK. Playwright E2E deferred to Phase 9 (runs against servers, not unit code).

Stage 1 (Phase 1+2): per-user locale profile + adapter layer — IN PROGRESS
Stage 1 (Phase 1+2): complete — commits 955c090, a5fe60f, 764f929, e14d4e5; backend 171/171, frontend unit 48/48, tsc clean, build OK; merged to mvp-1 (3679249) and pushed.
Rulings: (1) digits preference governs Persian UI; English UI always Latin digits — mixed prefs otherwise unreadable; cost: en+jalali shows latin digits (intended). (2) Worktree isolated on dedicated DB app_persian — shared dev DB had foreign migrations; cost: none, tests isolated. (3) formatNumber signature is (value, digits) — language does not change number separators; cost: none visible.
Stage 2 (Phase 3+4): calendar/time pickers + planner — IN PROGRESS
Stage 2 (Phase 3+4 core): complete — commit 5c1a7f0; frontend unit 60/60, tsc clean, build OK.
Rulings: (4) DayPicker onSelect/select hook unreliable in this setup (React 19 + custom dateLib); clicks wired via onDayClick while mode="single" supplies selected styling — cost: none observed, verified by tests both calendars. (5) ISO extraction uses Date LOCAL fields (isoFromLocalDate) — toISOString shifted days under Tehran TZ (the plan's midnight-boundary review focus); cost: none, pinned by tests. (6) TimePicker: hour + 5-min-step selects, labels in Persian digits by default, value contract stays Latin "HH:mm".
Remaining in Phase 4: occasion hints (deferred — needs verified year-specific holiday data), week-strip Jalali labels polish.
