// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { I18nProvider } from "@/i18n"
import { PriceInput } from "./price-input"

function renderPrice(props: Partial<React.ComponentProps<typeof PriceInput>>) {
  return render(
    <I18nProvider>
      <PriceInput id="price" value="" onChange={() => {}} {...props} />
    </I18nProvider>,
  )
}

describe("PriceInput", () => {
  it("accepts Persian digit input and stores Latin digits", () => {
    const onChange = vi.fn()
    const { container } = renderPrice({ onChange })
    const input = container.querySelector('input[id="price"]') as HTMLElement
    fireEvent.change(input, { target: { value: "۱۲۵۰۰۰۰۰" } })
    expect(onChange).toHaveBeenCalledWith("12500000")
  })

  it("accepts Arabic digit input and stores Latin digits", () => {
    const onChange = vi.fn()
    const { container } = renderPrice({ onChange })
    const input = container.querySelector('input[id="price"]') as HTMLElement
    fireEvent.change(input, { target: { value: "١٢٣٤" } })
    expect(onChange).toHaveBeenCalledWith("1234")
  })

  it("shows a live grouped preview with the Toman label", () => {
    const { container } = renderPrice({ value: "12500000" })
    expect(container.textContent).toContain("۱۲٬۵۰۰٬۰۰۰")
    expect(container.textContent).toContain("تومان")
  })

  it("strips separators and non-numeric characters", () => {
    const onChange = vi.fn()
    const { container } = renderPrice({ onChange })
    const input = container.querySelector('input[id="price"]') as HTMLElement
    fireEvent.change(input, { target: { value: "1,250.000-toman" } })
    expect(onChange).toHaveBeenCalledWith("1250000")
  })
})

it("does not mislabel a non-Toman amount", () => {
  const { container } = renderPrice({ value: "123", currency: "USD" })
  expect(container.textContent).toContain("USD")
  expect(container.textContent).not.toContain("تومان")
})
