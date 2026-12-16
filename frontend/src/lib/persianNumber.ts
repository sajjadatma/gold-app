import type { Language } from "@/i18n/language"

export type DigitPref = "latin" | "persian"

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"]
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"]

/** Renders Latin digits as Persian digits. */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(
    /[0-9]/g,
    (digit) => PERSIAN_DIGITS[Number(digit)],
  )
}

/**
 * Folds Persian (۰-۹) and Arabic-Indic (٠-٩) digits to Latin digits.
 * Used for parsing and comparison, never to rewrite stored text.
 */
export function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(digit)
    if (persianIndex >= 0) return String(persianIndex)
    return String(ARABIC_DIGITS.indexOf(digit))
  })
}

/**
 * Formats a number for a digits preference. `persian` uses Persian digits
 * with Persian separators; `latin` uses Latin digits with Latin separators.
 */
export function formatNumber(value: number, digits: DigitPref): string {
  const base = new Intl.NumberFormat(
    digits === "persian" ? "fa-IR" : "en-US",
  ).format(value)
  return digits === "persian" ? toPersianDigits(base) : toLatinDigits(base)
}

/** Formats a Toman amount ("۱۲٬۵۰۰٬۰۰۰ تومان" / "12,500,000 Toman"). */
export function formatToman(
  amount: number,
  language: Language,
  digits: DigitPref,
): string {
  const label = language === "fa" ? "تومان" : "Toman"
  return `${formatNumber(amount, digits)} ${label}`
}

/**
 * Formats a 24-hour "HH:mm" time. Persian mode follows the digits
 * preference; English always shows Latin digits. No timezone math: the
 * string is already Tehran local time.
 */
export function formatTime(
  time: string,
  language: Language,
  digits: DigitPref,
): string {
  const [hour = "00", minute = "00"] = time.split(":")
  const formatted = `${hour}:${minute}`
  if (language === "en" || digits === "latin") return toLatinDigits(formatted)
  return toPersianDigits(formatted)
}
