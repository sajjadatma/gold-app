// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { I18nProvider } from "@/i18n"
import { type CatalogFilterValues, ProductFilters } from "./ProductFilters"

const defaults: CatalogFilterValues = {
  q: "",
  status: "active",
  sort: "newest",
}
function renderFilters(
  values = defaults,
  onChange = vi.fn(),
  onClear = vi.fn(),
) {
  return {
    onChange,
    onClear,
    ...render(
      <I18nProvider>
        <ProductFilters
          values={values}
          onChange={onChange}
          onClear={onClear}
          resultCount={1}
          view="grid"
          onViewChange={vi.fn()}
        />
      </I18nProvider>,
    ),
  }
}

describe("product catalog controls", () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem("app_language", "en")
  })
  afterEach(cleanup)

  it("reveals labelled filters while keeping sort and view controls available", () => {
    renderFilters()
    const toggle = screen.getByRole("button", { name: /^filters/i })
    expect(toggle.getAttribute("aria-expanded")).toBe("false")
    expect(screen.queryByRole("combobox", { name: "Category" })).toBeNull()
    expect(screen.getByRole("combobox", { name: "Sort" })).toBeTruthy()
    expect(
      screen
        .getByRole("button", { name: "Grid view" })
        .getAttribute("aria-pressed"),
    ).toBe("true")
    fireEvent.click(toggle)
    expect(toggle.getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByRole("combobox", { name: "Category" })).toBeTruthy()
    expect(screen.getByRole("combobox", { name: "Status" })).toBeTruthy()
    expect(screen.getByRole("combobox", { name: "Readiness" })).toBeTruthy()
  })

  it("debounces search and clears both the input and filters", async () => {
    const { onChange, onClear } = renderFilters()
    const input = screen.getByRole("searchbox", {
      name: "Search by name or SKU",
    }) as HTMLInputElement
    fireEvent.change(input, { target: { value: "ring" } })
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ q: "ring" }))
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(input.value).toBe("")
    expect(onClear).toHaveBeenCalledOnce()
  })

  it("shows a localized active filter count", () => {
    renderFilters({ ...defaults, category: "ring", status: "all" })
    expect(
      screen.getByRole("button", { name: /^filters/i }).textContent,
    ).toContain("2")
  })
})
