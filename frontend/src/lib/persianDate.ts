import {
  isLeapJalaaliYear,
  jalaaliMonthLength,
  toGregorian,
  toJalaali,
} from "jalaali-js"

export type JalaliParts = { jy: number; jm: number; jd: number }

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const

/** Converts an ISO Gregorian date ("YYYY-MM-DD") to Jalali parts. */
export function isoToJalali(iso: string): JalaliParts {
  const [gy, gm, gd] = iso.split("-").map(Number)
  return toJalaali(gy, gm, gd)
}

/** Converts Jalali parts to an ISO Gregorian date string ("YYYY-MM-DD"). */
export function jalaliToIso({ jy, jm, jd }: JalaliParts): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${pad(gy)}-${pad(gm)}-${pad(gd)}`
}

/** Number of days in a Jalali month (1-12), leap-year aware. */
export function jalaliMonthLength(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm)
}

/** Whether a Jalali year has a 30-day Esfand. */
export function isJalaliLeapYear(jy: number): boolean {
  return isLeapJalaaliYear(jy)
}

/** Persian name of a Jalali month (1-12). */
export function jalaliMonthName(jm: number): string {
  return JALALI_MONTHS[jm - 1]
}

/**
 * Weekday index of an ISO date, Saturday-first (Saturday = 0, Friday = 6),
 * the Persian week convention.
 */
export function jalaliWeekdayIndex(iso: string): number {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay()
  // JS getUTCDay: Sunday=0 ... Saturday=6. Shift so Saturday becomes 0.
  return (day + 1) % 7
}

/** Adds whole days to an ISO date string, crossing month/year boundaries. */
export function addIsoDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/** Today's date in Tehran as an ISO Gregorian string. */
export function tehranIsoToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts()
  const part = (type: string) => parts.find((item) => item.type === type)?.value
  return `${part("year")}-${part("month")}-${part("day")}`
}

const jalaliFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: "Asia/Tehran",
  day: "numeric",
  month: "long",
  year: "numeric",
})

/** Formats an ISO date as a Jalali date with Persian digits, Tehran time. */
export function formatJalaliDate(iso: string): string {
  return jalaliFormatter.format(new Date(`${iso}T12:00:00Z`))
}
