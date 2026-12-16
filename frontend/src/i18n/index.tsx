import { DirectionProvider } from "@radix-ui/react-direction"
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import {
  formatNumber as formatNumberByDigits,
  toLatinDigits,
  toPersianDigits,
} from "@/lib/persianNumber"
import { fa } from "./fa"
import type { CalendarPref, DigitsPref, Language } from "./language"

export type { CalendarPref, DigitsPref, Language }

const LANGUAGE_KEY = "app_language"
const CALENDAR_KEY = "app_calendar"
const DIGITS_KEY = "app_digits"

const enLabels: Record<string, string> = {
  active: "Active",
  archived: "Archived",
  draft: "Draft",
  needs_review: "Needs review",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
  pending: "Pending",
  queued: "Queued",
  ready: "Ready",
  generating: "Generating",
  approved: "Approved",
  rejected: "Rejected",
  published: "Published",
  publish_failed: "Publish failed",
  needs_approval: "Needs approval",
  connected: "Connected",
  disconnected: "Disconnected",
  error: "Error",
  passed: "Passed",
  virtual: "Virtual",
  real: "Real",
  studio: "Studio",
  on_model: "On model",
  campaign: "Campaign",
  owner: "Owner",
  content_manager: "Content Manager",
  ok: "OK",
  warning: "Warning",
  blocked: "Blocked",
  brand_book: "Brand book",
  "brand book": "Brand book",
  logo: "Logo",
  font: "Font",
  image: "Image",
  campaign_reference: "Campaign reference",
  "campaign reference": "Campaign reference",
  pattern: "Pattern",
  graphic_element: "Graphic element",
  "graphic element": "Graphic element",
  design_source: "Design source",
  "design source": "Design source",
  other: "Other",
  ring: "Ring",
  necklace: "Necklace",
  bracelet: "Bracelet",
  earrings: "Earrings",
  set: "Set",
  pendant: "Pendant",
  low_resolution: "Low resolution",
  unusable_crop: "Unusable crop",
  underexposed: "Underexposed",
  overexposed: "Overexposed",
  likely_blurred: "Likely blurred",
  gender_presentation: "Gender presentation",
  "gender presentation": "Gender presentation",
  age_range: "Age range",
  "age range": "Age range",
  skin: "Skin",
  hair: "Hair",
  makeup: "Makeup",
  wardrobe: "Wardrobe",
  hands_and_nails: "Hands and nails",
  "hands and nails": "Hands and nails",
  posing: "Posing",
  notes: "Notes",
}

type Vars = Record<string, string | number>

type LocaleProfile = {
  language?: Language
  calendar?: CalendarPref
  digits?: DigitsPref
}

type I18nContextValue = {
  language: Language
  calendar: CalendarPref
  digits: DigitsPref
  dir: "ltr" | "rtl"
  locale: string
  setLanguage: (language: Language) => void
  setCalendar: (calendar: CalendarPref) => void
  setDigits: (digits: DigitsPref) => void
  adoptProfile: (profile: LocaleProfile) => void
  t: (key: string, vars?: Vars) => string
  formatNumber: (value: number) => string
  formatDate: (
    value: string | number | Date,
    options?: Intl.DateTimeFormatOptions,
  ) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

function initialLanguage(): Language {
  const saved = localStorage.getItem(LANGUAGE_KEY)
  if (saved === "fa" || saved === "en") return saved
  return "fa"
}

function initialCalendar(): CalendarPref {
  const saved = localStorage.getItem(CALENDAR_KEY)
  if (saved === "jalali" || saved === "gregorian") return saved
  return "jalali"
}

function initialDigits(): DigitsPref {
  const saved = localStorage.getItem(DIGITS_KEY)
  if (saved === "persian" || saved === "latin") return saved
  return "persian"
}

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    vars[key] === undefined ? `{${key}}` : String(vars[key]),
  )
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage)
  const [calendar, setCalendarState] = useState<CalendarPref>(initialCalendar)
  const [digits, setDigitsState] = useState<DigitsPref>(initialDigits)
  const dir = language === "fa" ? "rtl" : "ltr"
  // The calendar preference drives the calendar system; the language drives
  // month names, direction and labels.
  const locale = calendar === "jalali" ? `${language}-u-ca-persian` : language

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = dir
  }, [language, dir])

  const persist = useCallback((key: string, value: string) => {
    localStorage.setItem(key, value)
  }, [])

  const setLanguage = useCallback(
    (next: Language) => {
      setLanguageState(next)
      persist(LANGUAGE_KEY, next)
    },
    [persist],
  )

  const setCalendar = useCallback(
    (next: CalendarPref) => {
      setCalendarState(next)
      persist(CALENDAR_KEY, next)
    },
    [persist],
  )

  const setDigits = useCallback(
    (next: DigitsPref) => {
      setDigitsState(next)
      persist(DIGITS_KEY, next)
    },
    [persist],
  )

  // Stable identity: adopting must never re-trigger the sync effect that
  // applies it, so the server profile can't revert a fresh local choice.
  const adoptProfile = useCallback((profile: LocaleProfile) => {
    setLanguageState((prev) => {
      if (profile.language && profile.language !== prev) {
        localStorage.setItem(LANGUAGE_KEY, profile.language)
        return profile.language
      }
      return prev
    })
    setCalendarState((prev) => {
      if (profile.calendar && profile.calendar !== prev) {
        localStorage.setItem(CALENDAR_KEY, profile.calendar)
        return profile.calendar
      }
      return prev
    })
    setDigitsState((prev) => {
      if (profile.digits && profile.digits !== prev) {
        localStorage.setItem(DIGITS_KEY, profile.digits)
        return profile.digits
      }
      return prev
    })
  }, [])

  const t = useCallback(
    (key: string, vars?: Vars) => {
      const template =
        language === "fa" ? (fa[key] ?? key) : (enLabels[key] ?? key)
      return interpolate(template, vars)
    },
    [language],
  )

  // Digit glyphs: English UI is always Latin; Persian UI follows the digits
  // preference. Keeps mixed preferences predictable.
  const effectiveDigits: DigitsPref = language === "en" ? "latin" : digits

  const formatNumber = useCallback(
    (value: number) => formatNumberByDigits(value, effectiveDigits),
    [effectiveDigits],
  )

  const formatDate = useCallback(
    (
      value: string | number | Date,
      options: Intl.DateTimeFormatOptions = {
        year: "numeric",
        month: "short",
        day: "numeric",
      },
    ) => {
      const formatted = new Intl.DateTimeFormat(locale, options).format(
        value instanceof Date ? value : new Date(value),
      )
      return effectiveDigits === "persian"
        ? toPersianDigits(formatted)
        : toLatinDigits(formatted)
    },
    [locale, effectiveDigits],
  )

  const value = useMemo(
    () => ({
      language,
      calendar,
      digits,
      dir: dir as "ltr" | "rtl",
      locale,
      setLanguage,
      setCalendar,
      setDigits,
      adoptProfile,
      t,
      formatNumber,
      formatDate,
    }),
    [
      language,
      calendar,
      digits,
      dir,
      locale,
      setLanguage,
      setCalendar,
      setDigits,
      adoptProfile,
      t,
      formatNumber,
      formatDate,
    ],
  )

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  )
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error("useI18n must be used within I18nProvider")
  }
  return context
}

export function pageTitle(english: string, farsi: string): string {
  return initialLanguage() === "fa" ? farsi : english
}
