// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { I18nProvider } from "@/i18n"
import { TimePicker } from "./time-picker"

function renderPicker(props: Partial<React.ComponentProps<typeof TimePicker>>) {
  return render(
    <I18nProvider>
      <TimePicker value="14:30" onChange={() => {}} {...props} />
    </I18nProvider>,
  )
}

async function openAndPick(
  container: HTMLElement,
  name: RegExp,
  option: string,
) {
  fireEvent.click(within(container).getByRole("combobox", { name }))
  fireEvent.click(
    await screen.findByRole("option", { name: option }, { timeout: 2000 }),
  )
}

describe("TimePicker", () => {
  it("renders hour and minute comboboxes with 24h values", () => {
    const { container } = renderPicker({})
    expect(
      within(container).getByRole("combobox", { name: /hour|ساعت/i }),
    ).toBeTruthy()
    expect(
      within(container).getByRole("combobox", { name: /minute|دقیقه/i }),
    ).toBeTruthy()
  })

  it("shows the current time as the hour value", () => {
    const { container } = renderPicker({})
    const trigger = within(container).getByRole("combobox", {
      name: /hour|ساعت/i,
    })
    // Persian digits by default; the value contract stays "HH:mm" Latin.
    expect(trigger.textContent).toContain("۱۴")
  })

  it("emits an updated HH:mm when the hour changes", async () => {
    const onChange = vi.fn()
    const { container } = renderPicker({ onChange })
    await openAndPick(container, /hour|ساعت/i, "۰۹")
    expect(onChange).toHaveBeenCalledWith("09:30")
  })

  it("emits an updated time when the minute changes", async () => {
    const onChange = vi.fn()
    const { container } = renderPicker({ onChange })
    await openAndPick(container, /minute|دقیقه/i, "۴۵")
    expect(onChange).toHaveBeenCalledWith("14:45")
  })

  it("pads single-digit values", async () => {
    const onChange = vi.fn()
    const { container } = render(
      <I18nProvider>
        <TimePicker value="09:05" onChange={onChange} />
      </I18nProvider>,
    )
    await openAndPick(container, /minute|دقیقه/i, "۰۰")
    expect(onChange).toHaveBeenCalledWith("09:00")
  })
})
