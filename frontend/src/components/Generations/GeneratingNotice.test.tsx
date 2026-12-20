// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { I18nProvider } from "@/i18n"
import { GeneratingNotice } from "./GeneratingNotice"

function renderNotice(ui: ReactNode) {
  return render(<I18nProvider>{ui}</I18nProvider>)
}

describe("GeneratingNotice", () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem("app_language", "en")
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("announces the generating state with a polite live status", () => {
    renderNotice(<GeneratingNotice label="Generating your image" />)
    const status = screen.getByRole("status")
    expect(status.getAttribute("aria-live")).toBe("polite")
    expect(status.textContent).toContain("Generating your image")
    expect(status.textContent).toMatch(/1–2 minutes/)
  })

  it("shows an elapsed timer that ticks every second, hidden from screen readers", () => {
    renderNotice(<GeneratingNotice label="Generating your image" />)
    const timer = document.querySelector("[data-elapsed]")
    expect(timer).not.toBeNull()
    expect(timer?.getAttribute("aria-hidden")).toBe("true")
    expect(timer?.textContent).toContain("0:00")

    act(() => {
      vi.advanceTimersByTime(65_000)
    })
    expect(timer?.textContent).toContain("1:05")
  })

  it("renders the inline variant with label and elapsed time but no panel bar", () => {
    renderNotice(
      <GeneratingNotice variant="inline" label="Refining your image" />,
    )
    const status = screen.getByRole("status")
    expect(status.textContent).toContain("Refining your image")
    expect(status.querySelector("[data-elapsed]")?.textContent).toContain(
      "0:00",
    )
    expect(status.querySelector(".generating-bar")).toBeNull()
  })

  it("uses Persian digits for the elapsed timer in Persian", () => {
    localStorage.setItem("app_language", "fa")
    renderNotice(<GeneratingNotice label="در حال ساخت تصویر" />)
    const timer = document.querySelector("[data-elapsed]")
    expect(timer?.textContent).toContain("۰:۰۰")
  })
})
