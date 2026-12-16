// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { I18nProvider, useI18n } from "@/i18n"
import LocaleSettings from "./LocaleSettings"

const updateUserMe = vi.fn()

vi.mock("@/client", () => ({
  UsersService: {
    updateUserMe: (args: unknown) => updateUserMe(args),
  },
}))

const probe: { value: Record<string, unknown> } = { value: {} }

function ProfileProbe() {
  const { language, calendar, digits } = useI18n()
  probe.value = { language, calendar, digits }
  return null
}

function renderPanel() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <LocaleSettings />
        <ProfileProbe />
      </I18nProvider>
    </QueryClientProvider>,
  )
}

async function pickComboboxValue(name: RegExp, optionText: string) {
  await userEvent.click(screen.getByRole("combobox", { name }))
  await userEvent.click(await screen.findByRole("option", { name: optionText }))
}

describe("LocaleSettings", () => {
  beforeEach(() => {
    localStorage.clear()
    updateUserMe.mockReset()
    updateUserMe.mockResolvedValue({ data: {} })
  })

  it("renders language and calendar preferences with a digits explanation", () => {
    renderPanel()
    expect(
      screen.getByRole("combobox", { name: /language|زبان/i }),
    ).toBeTruthy()
    expect(
      screen.getByRole("combobox", { name: /calendar|تقویم/i }),
    ).toBeTruthy()
    // Digits follow the language now; no separate preference control.
    expect(
      screen.queryByRole("combobox", { name: /digits|اعداد/i }),
    ).toBeNull()
    expect(
      screen.getByText(/Digits follow the interface language|نمایش اعداد/),
    ).toBeTruthy()
  })

  it("switching language updates the context and persists to the server", async () => {
    renderPanel()
    await pickComboboxValue(/language|زبان/i, "English")
    await waitFor(() => {
      expect(updateUserMe).toHaveBeenCalledWith({
        body: { language: "en" },
      })
    })
    expect(probe.value.language).toBe("en")
  })

  it("switching calendar persists to the server", async () => {
    renderPanel()
    await pickComboboxValue(/calendar|تقویم/i, "Gregorian")
    await waitFor(() => {
      expect(updateUserMe).toHaveBeenCalledWith({
        body: { calendar: "gregorian" },
      })
    })
    expect(probe.value.calendar).toBe("gregorian")
  })
})
