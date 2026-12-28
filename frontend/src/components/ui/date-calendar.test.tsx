// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { DateCalendar } from "./date-calendar"

describe("DateCalendar (jalali mode)", () => {
  it("renders the Jalali month for an ISO date", () => {
    render(<DateCalendar calendar="jalali" language="fa" value="2026-03-21" />)
    // 2026-03-21 is 1 Farvardin 1405
    expect(screen.getByText(/فروردین/)).toBeTruthy()
  })

  it("emits the ISO Gregorian date when a Jalali day is clicked", () => {
    const onChange = vi.fn()
    const { container } = render(
      <DateCalendar
        calendar="jalali"
        language="fa"
        value="2026-03-21"
        onChange={onChange}
      />,
    )
    // Click the selected day cell (the only one marked selected)
    const day = container.querySelector('td[aria-selected="true"]')
    fireEvent.click(day?.querySelector("button") ?? day!)
    expect(onChange).toHaveBeenCalledWith("2026-03-21")
  })
})

describe("DateCalendar (gregorian mode)", () => {
  it("renders the Gregorian month for an ISO date", () => {
    render(
      <DateCalendar calendar="gregorian" language="en" value="2026-03-21" />,
    )
    expect(screen.getByText(/March/)).toBeTruthy()
  })

  it("emits the ISO date when a Gregorian day is clicked", () => {
    const onChange = vi.fn()
    const { container } = render(
      <DateCalendar
        calendar="gregorian"
        language="en"
        value="2026-03-21"
        onChange={onChange}
      />,
    )
    const day = container.querySelector('td[aria-selected="true"]')
    fireEvent.click(day?.querySelector("button") ?? day!)
    expect(onChange).toHaveBeenCalledWith("2026-03-21")
  })
})

it("lets users navigate away from the selected month", () => {
  const { container } = render(<DateCalendar calendar="gregorian" language="en" value="2026-03-21" />)
  fireEvent.click(container.querySelector(".rdp-button_next")!)
  expect(container.textContent).toContain("April")
})
