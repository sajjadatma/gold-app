// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { I18nProvider } from "@/i18n"
import { LanguageSwitcher } from "./LanguageSwitcher"

const updateUserMe = vi.fn()

vi.mock("@/client", () => ({
  UsersService: {
    updateUserMe: (args: unknown) => updateUserMe(args),
  },
}))

async function openMenuAndPick(label: string) {
  const all = screen.getAllByRole("button", { name: /language|زبان/i })
  const trigger = all[all.length - 1] as HTMLElement
  await userEvent.click(trigger)
  await userEvent.click(await screen.findByRole("menuitem", { name: label }))
}

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    localStorage.clear()
    updateUserMe.mockReset()
    updateUserMe.mockResolvedValue({ data: {} })
  })

  it("switches the language", async () => {
    const queryClient = new QueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <LanguageSwitcher />
        </I18nProvider>
      </QueryClientProvider>,
    )
    await openMenuAndPick("English")
    expect(localStorage.getItem("app_language")).toBe("en")
  })

  it("persists the choice to the server when signed in", async () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(["currentUser"], { email: "user@example.com" })
    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <LanguageSwitcher />
        </I18nProvider>
      </QueryClientProvider>,
    )
    await openMenuAndPick("English")
    expect(updateUserMe).toHaveBeenCalledWith({ body: { language: "en" } })
  })

  it("does not call the server when not logged in", async () => {
    const queryClient = new QueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <LanguageSwitcher />
        </I18nProvider>
      </QueryClientProvider>,
    )
    await openMenuAndPick("English")
    expect(updateUserMe).not.toHaveBeenCalled()
  })
})
