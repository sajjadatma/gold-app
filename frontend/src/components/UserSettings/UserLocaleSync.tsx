import { useEffect } from "react"

import { useI18n } from "@/i18n"

type LocaleUser = {
  language?: string
  calendar?: string
  digits?: string
}

/**
 * Bridges the authenticated user's server-side locale profile into the i18n
 * context. Renders nothing; mount once inside the authenticated layout.
 */
export function UserLocaleSync({
  user,
}: {
  user: LocaleUser | null | undefined
}) {
  const { adoptProfile } = useI18n()

  useEffect(() => {
    if (!user?.language) return
    if (
      (user.language === "fa" || user.language === "en") &&
      (user.calendar === "jalali" || user.calendar === "gregorian") &&
      (user.digits === "persian" || user.digits === "latin")
    ) {
      adoptProfile({
        language: user.language,
        calendar: user.calendar,
        digits: user.digits,
      })
    }
  }, [user?.language, user?.calendar, user?.digits, adoptProfile])

  return null
}

export default UserLocaleSync
