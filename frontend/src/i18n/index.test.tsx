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

  it("formats numbers with the digits preference", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.formatNumber(12500000)).toBe("۱۲٬۵۰۰٬۰۰۰")
    act(() => result.current.setDigits("latin"))
    expect(result.current.formatNumber(12500000)).toBe("12,500,000")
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

  it("switches to Latin digits while keeping Jalali month names", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() => result.current.setDigits("latin"))
    expect(result.current.formatDate("2026-03-21")).toBe("1 فروردین 1405")
  })

  it("keeps Latin digits in English regardless of the digits preference", () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    act(() => result.current.setLanguage("en"))
    act(() => result.current.setDigits("persian"))
    expect(result.current.formatNumber(12500000)).toBe("12,500,000")
    act(() => result.current.setCalendar("gregorian"))
    expect(result.current.formatDate("2026-03-21", { year: "numeric" })).toBe(
      "2026",
    )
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
