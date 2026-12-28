import { useMutation, useQueryClient } from "@tanstack/react-query"

import { UsersService, type UserUpdateMe } from "@/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { handleError } from "@/utils"

/**
 * Per-user locale preferences: UI language, calendar system and digit glyphs.
 * Each change is applied to the running UI immediately and persisted to the
 * user profile so it follows the account across devices.
 */
const LocaleSettings = () => {
  const { t, language, calendar, setLanguage, setCalendar, formatDate } =
    useI18n()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (data: UserUpdateMe) =>
      UsersService.updateUserMe({ body: data }),
    onSuccess: () => {
      showSuccessToast(t("Preferences saved"))
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] })
    },
  })

  const change = (patch: UserUpdateMe) => {
    mutation.mutate(patch)
  }

  const languageLabel = language === "fa" ? "فارسی" : "English"
  const calendarLabel = calendar === "jalali" ? t("Jalali") : t("Gregorian")

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>{t("Language & region")}</CardTitle>
        <CardDescription>
          {t("Choose how dates, numbers and labels appear for you.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="locale-language">{t("Language")}</Label>
          <Select
            value={language}
            onValueChange={(value) => {
              setLanguage(value as "fa" | "en")
              change({ language: value as "fa" | "en" })
            }}
          >
            <SelectTrigger id="locale-language" disabled={mutation.isPending}>
              <SelectValue>{languageLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fa">فارسی</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="locale-calendar">{t("Calendar")}</Label>
          <Select
            value={calendar}
            onValueChange={(value) => {
              setCalendar(value as "jalali" | "gregorian")
              change({ calendar: value as "jalali" | "gregorian" })
            }}
          >
            <SelectTrigger id="locale-calendar" disabled={mutation.isPending}>
              <SelectValue>{calendarLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="jalali">{t("Jalali")}</SelectItem>
              <SelectItem value="gregorian">{t("Gregorian")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm text-muted-foreground">
          {t(
            "Digits follow the interface language: Persian digits in Persian, Latin digits in English.",
          )}
        </p>
        <p className="rounded-[14px] bg-muted/70 px-3.5 py-2.5 text-sm text-muted-foreground">
          {t("Dates appear like this: {date}", {
            date: formatDate(new Date(), { dateStyle: "full" }),
          })}
        </p>
      </CardContent>
    </Card>
  )
}

export default LocaleSettings
