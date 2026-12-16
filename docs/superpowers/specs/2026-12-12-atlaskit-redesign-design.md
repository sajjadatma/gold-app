# Design: Gold Studio Frontend Redesign — "Atelier" World (change_v1)

Date: 2026-12-12
Status: Approved by user (dashboard mockup approved in browser session)
Approved visual reference: `docs/design/change_v1.html` ("Atelier, balanced" dashboard)

## Intent and why

Redesign the entire frontend with real soul: the user rejected stock design systems as "no soul" (Atlaskit, Gestalt, baseline Material were all previewed and passed over). Final decision: **MUI (Material Design 3 components) as the technical base + a bespoke "Atelier" theme world** that gives the jewelry-brand-studio product its own identity.

Decision trail:
1. Atlaskit (chosen, then swapped for Gestalt)
2. Gestalt (previewed — beautiful but **end-of-life**, deprecated Nov 2025, frozen at v177.0.13 → rejected)
3. Material baseline (viable but "no soul")
4. "Atelier" custom world (formal variant → user: too formal)
5. "Warm Atelier" cozy variant (user: went too far)
6. **"Atelier, balanced" — approved (change_v1)**: warm but composed

## The Atelier world (approved look)

- **Base**: `@mui/material` (current major, actively maintained, React 19 first-class, RTL + dark mode built-in). MUI X for Data Grid and Charts where needed.
- **Palette**: cream paper (`#fdf8f0` background, `#fff` cards), warm ink text (`#3d362c`), honey-gold accent (`#d98e2b` / `#e9b44c`), warm hairline borders (`#f0e6d6`, `#eadfd0`). Status: green `#e9f2e4/#4a7c2f`, honey `#f6ecd0/#a3851a`, terracotta `#f9e4d8/#b05c30`.
- **Type**: Fraunces (editorial serif, headings + numerals) + Inter (UI text). FA mode: Vazirmatn (Charlie/Roboto have no Persian glyphs).
- **Geometry**: 14px card radius, pill buttons, composed hover (lift 2px, no tilt).
- **Moments (rationed)**: italic serif subline under page greetings; one handwritten/script accent per page at most; "Running…" pulse chip; gold bar in active nav item; staggered fade-up page entrance; `prefers-reduced-motion` respected.
- **Copy tone**: warm but calm ("Fresh from the studio", "View all →"); no emoji as icons.

## Goals

- Replace shadcn/Radix + Tailwind-styled components with MUI components themed to the Atelier tokens, across all ~20 routes.
- Atelier shell: top bar (logo mark, search pill, "New piece", avatar) + grouped collapsible side navigation (Workspace / Catalog / House), honey bar on active item.
- Page-header pattern per page; Atelier-styled empty states, skeletons, chips, banners.
- Full functionality parity; EN/FA + RTL preserved; all existing Playwright E2E tests pass (testids preserved).

## Non-goals

- No backend/API changes; no OpenAPI changes; no new features.
- No router/framework migration (stays Vite + React 19 + TanStack Router/Query).

## Anti-goals (failure states)

- Stock-template look (default MUI purple/blue "SaaS" energy) or mixed design language.
- Broken RTL/Persian rendering; weakened tests (forbidden by AGENTS.md).
- Over-decoration: emoji icons, script text everywhere, gradient soup, scroll-jacking.

## Constraints (verified)

- MUI current majors list `react ^17 || ^18 || ^19` peers (verified Dec 2026); needs `@emotion/react` + `@emotion/styled`.
- RTL: MUI supports via `direction`/`CacheProvider` with stylis RTL plugin.
- Dark mode: MUI theme light/dark; keep existing light/dark/system toggle behavior.
- react-hook-form: kept; MUI TextField/Select registered as RHF-controlled inputs (thin adapters).
- Keep Tailwind for pure layout utilities only; all colors/spacing/type/radius come from the Atelier MUI theme tokens.

## Skill roles during build

- **animate / choreograph / review-animations / interrupt-ui (emilkowalski)**: motion decisions, entrance choreography, interruption rules.
- **interface-design, frontend-design, web-design-guidelines**: product UI craft and consistency.
- **taste-skill, impeccable**: craft floor, a11y, critique/audit/polish gates per phase.
- **ui-ux-pro-max**: targeted domain searches (forms, contrast, dark mode).
- **emil-design-eng**: polish details (hover/press states, tooltip timing, popover origin).
- **fix-layout-shift, animation-performance**: perf gates.
- **react-best-practices**: React 19 patterns.

## Phases (each ends with tests + commit + push per AGENTS.md)

1. **Foundation**: install MUI + emotion, build Atelier theme (light/dark), fonts (Fraunces/Inter/Vazirmatn), RTL cache, replace index.css theme.
2. **Shell**: top bar + grouped sidebar + brand switcher + Create menu, page-header pattern component, RTL collapse.
3. **Auth pages**: login, signup, recover/reset password.
4. **Catalog**: dashboard, brands, products, items, models.
5. **Workspace**: studio (generations), content, social.
6. **Admin & settings**: team, admin, user settings.
7. **Polish gate**: impeccable audit/polish, motion review, RTL/FA sweep, dark sweep, Playwright green.

## Left to the builder

- Exact MUI component mapping per existing shadcn component (mapping table per phase PR).
- Table choice: MUI Data Grid (MUI X community) vs plain MUI Table styled with tokens — pick the simpler that meets the DataTable features.
- Micro-copy inside existing label keys (no new English strings without FA translations).

## change_v2 (2026-12-12, approved): Canvas layout + stone/gold tokens

Approved reference: `docs/design/change_v2.html` (living-gradient preview).

- **Layout (Finexy structure)**: one white rounded canvas on a porcelain ground; horizontal pill nav with dark active pill; floating icon rail (theme toggles + nav + help/logout); top bar holds logo pill, pill nav, search, user pill. All pages render inside the canvas.
- **Tokens (stone/gold, ui-ux-pro-max validated)**: ink #1C1917, ink-2 #44403C, muted #78716C, faint #A8A29E, ground #FAFAF9, fill #F5F5F4, line #E7E5E4; gold text #A16207; gold gradient surfaces #E8B33B→#B45309; good #15803D / warn #B45309 / bad #B91C1C with washes. Gold gradient = surfaces only; #A16207 = text only.
- **Type**: Manrope (UI, 400/500/600/700/800 ladder, tabular numerals) + Fraunces (display, -0.5px tracking) + Arad (FA, variable) + Vazirmatn fallback.
- **Icons**: Material Symbols Rounded, self-hosted variable font; outline at rest, FILL 1 on active.
- **Motion**: entrance 300ms ease-out with 40ms stagger; count-up counters; growing bars (damped); hover lift with icon fill; press-on-touch scale; spring segmented thumb; pulsing running status; sheen on gold surfaces; **animated ambient background** (three blurred gold/amber/terracotta blobs, 26–38s alternate loops, transform-only, will-change on ambient layer only); all resting under prefers-reduced-motion.
- **Dashboard (change_v2)**: greeting row + segmented filter; bento row 1 = catalog value card (Transfer/Request + brands row), gold hero (AI generations + quota), products/social stat cards, generations chart; row 2 = monthly quota card + approval nudge, recent generations table with search + filter.
