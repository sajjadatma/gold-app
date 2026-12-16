// @vitest-environment jsdom
import { render } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"

import { I18nProvider, useI18n } from "@/i18n"
import { UserLocaleSync } from "./UserLocaleSync"

const profileProbe: { value: Record<string, unknown> } = { value: {} }

function ProfileProbe() {
  const { language, calendar, digits } = useI18n()
  profileProbe.value = { language, calendar, digits }
  return null
}

function renderSync(user: Record<string, string> | null) {
  return render(
    <I18nProvider>
      <UserLocaleSync user={user as never} />
      <ProfileProbe />
    </I18nProvider>,
  )
}

describe("UserLocaleSync", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("applies the server-side locale profile", () => {
    renderSync({
      language: "en",
      calendar: "gregorian",
      digits: "latin",
    })
    expect(profileProbe.value).toEqual({
      language: "en",
      calendar: "gregorian",
      digits: "latin",
    })
  })

  it("does nothing without a user", () => {
    renderSync(null)
    expect(profileProbe.value.language).toBe("fa")
    expect(profileProbe.value.calendar).toBe("jalali")
  })

  it("keeps defaults for a user without locale fields", () => {
    renderSync({ email: "a@b.c" })
    expect(profileProbe.value.language).toBe("fa")
  })
})
