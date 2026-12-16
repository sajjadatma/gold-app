# Persian-First, English-Ready Localization Plan — زرنگار

Spec source: approved conversational design (2026-12-16). Governing principle:
**locale is a display concern, never a data concern.** Data layer stays
locale-neutral (Gregorian ISO dates, UTC timestamps, raw numbers, IRT codes,
original user text). Formatting happens only at the display boundary, driven by
a per-user locale profile. An English customer must get a first-class
experience: Gregorian calendar, LTR, Latin digits, English labels — reading the
exact same rows a Persian user reads as Jalali/Persian/RTL.

## Phases (build order)

1. **Per-user locale profile** — user fields `language` (fa|en), `calendar`
   (jalali|gregorian), `digits` (persian|latin); server-persisted; defaults
   fa/jalali/persian; UI language is per user, never per brand. Settings panel
   to change them. Alembic migration + user update endpoint + regenerated
   client.
2. **Locale adapter layer** — `lib/persianDate.ts` (Jalali↔Gregorian,
   leap-year-safe, calendar-preference formatting), `lib/persianNumber.ts`
   (digits/separators), `lib/persianText.ts` (ي→ی, ك→ک, Arabic/Persian digit
   folding — for search/compare only, never rewrites stored data). Native
   `Intl.DateTimeFormat` with `fa-IR-u-ca-persian` / Gregorian.
3. **Calendar & time components** — `ui/date-picker.tsx` (calendar-popover,
   honors calendar preference, Jalali month names, Saturday-first, Friday/today
   highlight, Gregorian mode), `ui/time-picker.tsx` (24h, digit-aware).
   Planner native `type="date"` inputs replaced.
4. **Persian planner view** — Saturday–Friday weeks both languages, Jalali
   month navigation in jalali mode, امروز/هفته قبل/هفته بعد via t(). API
   contract unchanged: planner `day` = Gregorian date, `planned_time` = local
   Tehran time. Iranian occasions module only surfaces in jalali mode.
5. **Currency & jewelry units** — IRT default unchanged; display
   `12,500,000 Toman` / `۱۲٬۵۰۰٬۰۰۰ تومان` from same stored values;
   `ui/price-input.tsx` live grouping, accepts ۱۲٣/123 digits, folds on submit;
   weight/purity/percent by locale; no automatic Rial↔Toman conversion.
6. **RTL/LTR symmetry** — logical CSS properties only (ms-/me-/ps-/pe-/start/
   end), directional icons flip via rtl:/ltr: variants, audit shared
   components + screens in both directions, mixed-direction text, Vazirmatn
   for fa / project Latin font for en via the adapter.
7. **Persian AI content** — brand field `content_language` (default fa,
   user-selectable) independent of UI language; provider prompts for natural
   Iranian register, tones, نیم‌فاصله, Persian hashtags, jewelry terminology;
   fake provider deterministic per content_language; exported images verified.
8. **Emails & system messages** — email language = recipient user's language;
   Persian+English template pairs (welcome, reset, invite, notices); RTL-aware
   inline-styled templates; all error strings in both dictionaries.
9. **Verification** — Jalali conversion/leap-year tests, Tehran midnight
   boundary tests, calendar persistence in both modes, digit folding, currency
   precision, search normalization, fa+en Playwright/Storybook passes,
   untranslated-string sweep.

Review Focus (inputs not covered by task tests, most likely first):
- Persian digit input `۱۲۳` / Arabic `١٢٣` folded to plain digits on submit
- Leap-year dates (Esfand 30) converting correctly both directions
- Tehran midnight boundary: a date near midnight must not shift days
- English mode: same data renders Gregorian/Latin/LTR without breaking fa mode
- Search folding must not mutate stored text
