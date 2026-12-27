// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"

import { I18nProvider, useI18n } from "./index"

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>{children}</I18nProvider>
)

describe("I18nProvider locale profile", () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = ""
    document.documentElement.dir = ""
  })

  it("defaults to Persian, Jalali, Persian digits", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.language).toBe("fa")
    expect(result.current.calendar).toBe("jalali")
    expect(result.current.digits).toBe("persian")
    expect(result.current.dir).toBe("rtl")
  })

  it("formats numbers with Persian digits in Persian", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.formatNumber(12500000)).toBe("۱۲٬۵۰۰٬۰۰۰")
  })

  it("keeps Persian digits in Persian even when a Latin preference is stored", () => {
    localStorage.setItem("app_digits", "latin")
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.digits).toBe("persian")
    expect(result.current.formatNumber(12500000)).toBe("۱۲٬۵۰۰٬۰۰۰")
  })

  it("formats dates with the Jalali calendar in Persian", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.formatDate("2026-03-21")).toContain("فروردین")
  })

  it("formats dates with the Gregorian calendar in English", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() => result.current.setLanguage("en"))
    act(() => result.current.setCalendar("gregorian"))
    expect(result.current.dir).toBe("ltr")
    expect(result.current.formatDate("2026-03-21")).toBe("Mar 21, 2026")
  })

  it("keeps the Jalali calendar working in English", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() => result.current.setLanguage("en"))
    expect(result.current.formatDate("2026-03-21")).toContain("Farvardin")
  })

  it("uses Latin digits in English while keeping Jalali month names", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() => result.current.setLanguage("en"))
    const formatted = result.current.formatDate("2026-03-21")
    expect(formatted).toContain("Farvardin")
    expect(formatted).not.toMatch(/[۰-۹]/)
  })

  it("always uses Latin digits in English", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() => result.current.setLanguage("en"))
    expect(result.current.formatNumber(12500000)).toBe("12,500,000")
    act(() => result.current.setCalendar("gregorian"))
    expect(result.current.formatDate("2026-03-21", { year: "numeric" })).toBe(
      "2026",
    )
  })

  it("switching the language switches the digits immediately", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.formatNumber(7)).toBe("۷")
    act(() => result.current.setLanguage("en"))
    expect(result.current.digits).toBe("latin")
    expect(result.current.formatNumber(7)).toBe("7")
  })

  it("adopts a server-side user profile", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() =>
      result.current.adoptProfile({
        language: "en",
        calendar: "gregorian",
        digits: "latin",
      }),
    )
    expect(result.current.language).toBe("en")
    expect(result.current.calendar).toBe("gregorian")
    // Digits are no longer a separate preference: they follow the language.
    expect(result.current.digits).toBe("latin")
  })

  it("persists the profile to localStorage for pre-login use", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() =>
      result.current.adoptProfile({ language: "en", calendar: "gregorian" }),
    )
    expect(localStorage.getItem("app_language")).toBe("en")
  })
})
