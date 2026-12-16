import { describe, expect, it } from "vitest"

import {
  addIsoDays,
  formatJalaliDate,
  isoToJalali,
  jalaliMonthLength,
  jalaliMonthName,
  jalaliToIso,
  jalaliWeekdayIndex,
  tehranIsoToday,
} from "./persianDate"

describe("isoToJalali / jalaliToIso round-trip", () => {
  it("converts 2026-03-21 (Nowruz 1405) to 1 Farvardin 1405", () => {
    expect(isoToJalali("2026-03-21")).toEqual({ jy: 1405, jm: 1, jd: 1 })
    expect(jalaliToIso({ jy: 1405, jm: 1, jd: 1 })).toBe("2026-03-21")
  })

  it("round-trips an ordinary date", () => {
    const iso = "2025-08-04"
    expect(jalaliToIso(isoToJalali(iso))).toBe(iso)
  })

  it("handles Esfand 30 of a leap Jalali year (1403)", () => {
    // 1403 is a leap Jalali year; Esfand 30 == 2025-03-20
    expect(jalaliToIso({ jy: 1403, jm: 12, jd: 30 })).toBe("2025-03-20")
    expect(isoToJalali("2025-03-20")).toEqual({ jy: 1403, jm: 12, jd: 30 })
  })

  it("handles the day before and after Esfand 30", () => {
    expect(isoToJalali("2025-03-19")).toEqual({ jy: 1403, jm: 12, jd: 29 })
    // 1404 is not a leap year, so Farvardin 1 falls on 2025-03-21
    expect(isoToJalali("2025-03-21")).toEqual({ jy: 1404, jm: 1, jd: 1 })
  })
})

describe("jalaliMonthLength", () => {
  it("gives 29 days for Esfand of a non-leap year", () => {
    expect(jalaliMonthLength(1404, 12)).toBe(29)
  })

  it("gives 30 days for Esfand of a leap year", () => {
    expect(jalaliMonthLength(1403, 12)).toBe(30)
  })

  it("gives 31 days for the first six months", () => {
    expect(jalaliMonthLength(1404, 6)).toBe(31)
  })

  it("gives 30 days for months 7-11", () => {
    expect(jalaliMonthLength(1404, 7)).toBe(30)
  })
})

describe("jalaliMonthName", () => {
  it("returns Persian month names", () => {
    expect(jalaliMonthName(1)).toBe("فروردین")
    expect(jalaliMonthName(12)).toBe("اسفند")
  })
})

describe("jalaliWeekdayIndex", () => {
  it("is Saturday-first: Saturday is 0, Friday is 6", () => {
    // 2026-12-12 is a Saturday
    expect(jalaliWeekdayIndex("2026-12-12")).toBe(0)
    // 2026-12-18 is a Friday
    expect(jalaliWeekdayIndex("2026-12-18")).toBe(6)
  })
})

describe("addIsoDays", () => {
  it("crosses month boundaries without shifting days", () => {
    expect(addIsoDays("2026-11-30", 1)).toBe("2026-12-01")
    expect(addIsoDays("2027-03-01", -1)).toBe("2027-02-28")
  })
})

describe("tehranIsoToday", () => {
  it("returns an ISO date string", () => {
    expect(tehranIsoToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe("formatJalaliDate", () => {
  it("formats a Jalali date in Persian digits", () => {
    const formatted = formatJalaliDate("2026-03-21")
    expect(formatted).toBe("۱ فروردین ۱۴۰۵")
  })
})
