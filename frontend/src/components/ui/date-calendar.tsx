import { DayPicker, DateLib, type DayPickerProps } from "react-day-picker"
import * as dateFnsJalali from "date-fns-jalali"
import { faIR } from "date-fns-jalali/locale"
import { enUS } from "date-fns/locale"

import type { CalendarPref, Language } from "@/i18n/language"

type DateCalendarProps = {
  /** The selected date as an ISO Gregorian string ("YYYY-MM-DD"). */
  value?: string
  /** Emits the chosen date as an ISO Gregorian string. */
  onChange?: (iso: string) => void
  calendar: CalendarPref
  language: Language
  className?: string
}

/** date-fns locale used for weekday/month labels in the DayPicker grid. */
function dayPickerLocale(language: Language) {
  return language === "fa" ? faIR : enUS
}

/**
 * Extracts the Gregorian calendar date from a Date's LOCAL fields.
 * toISOString() would shift days across timezones; local midnight dates are
 * the intended day in every timezone.
 */
function isoFromLocalDate(day: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`
}

/**
 * Inline calendar that renders in the Jalali or Gregorian system. The value
 * and change events are always ISO Gregorian strings — the API contract —
 * regardless of the calendar shown.
 */
export function DateCalendar({
  value,
  onChange,
  calendar,
  language,
  className,
}: DateCalendarProps) {
  const selected = value ? new Date(`${value}T12:00:00`) : undefined

  const props: DayPickerProps = {
    mode: "single", // supplies the selected-day styling via `selected`
    selected,
    defaultMonth: selected, // open the grid on the value's month
    weekStartsOn: 6, // Saturday, the Persian week convention
    locale: dayPickerLocale(language),
    className,
    onDayClick: (day) => {
      onChange?.(isoFromLocalDate(day))
    },
  }

  if (calendar === "jalali") {
    const jalaliLib = new DateLib({ locale: faIR }, dateFnsJalali)
    return (
      <DayPicker {...props} dateLib={jalaliLib} dir={language === "fa" ? "rtl" : "ltr"} />
    )
  }

  return <DayPicker {...props} />
}
