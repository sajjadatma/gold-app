import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { AxiosError } from "axios"
import { useEffect } from "react"
import { z } from "zod"
import { UsersService } from "@/client"
import { Preferences } from "@/components/Calendar/Inbox"
import { PageHeader } from "@/components/Shell/PageHeader"
import ChangePassword from "@/components/UserSettings/ChangePassword"
import DeleteAccount from "@/components/UserSettings/DeleteAccount"
import LocaleSettings from "@/components/UserSettings/LocaleSettings"
import UserInformation from "@/components/UserSettings/UserInformation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import useAuth from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"

const tabsConfig = (t: (key: string) => string) => [
  { value: "my-profile", title: t("My profile"), component: UserInformation },
  { value: "locale", title: t("Language & region"), component: LocaleSettings },
  { value: "password", title: t("Password"), component: ChangePassword },
  { value: "danger-zone", title: t("Danger zone"), component: DeleteAccount },
]

export const Route = createFileRoute("/_layout/settings")({
  component: UserSettings,
  validateSearch: z.object({ token: z.string().optional().catch("") }),
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Settings - Jewelry Brand Studio",
          "تنظیمات - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function EmailConfirmFromLink() {
  const { token } = Route.useSearch()
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  useEffect(() => {
    if (!token) return
    UsersService.confirmEmailChange({ body: { token } })
      .then(async (response) => {
        showSuccessToast(t("Email updated"))
        queryClient.setQueryData(["currentUser"], response.data)
      })
      .catch((error: unknown) => {
        // The link may be consumed, expired, or for a different account.
        showErrorToast(
          error instanceof AxiosError
            ? (error.response?.data?.detail ?? t("Invalid or expired link"))
            : t("Invalid or expired link"),
        )
      })
  }, [token, queryClient, showSuccessToast, showErrorToast, t])

  return null
}

function UserSettings() {
  const { user: currentUser } = useAuth()
  const { t } = useI18n()
  const tabs = tabsConfig(t)

  if (!currentUser) {
    return null
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      <EmailConfirmFromLink />
      <Preferences />
      <PageHeader
        title={t("User Settings")}
        subtitle={t("Manage your account settings and preferences")}
      />

      <Tabs
        defaultValue="my-profile"
        className="gap-4 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:items-start md:gap-6"
      >
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-[22px] p-1 md:grid-cols-1 md:items-stretch">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="min-h-11 justify-start px-4 text-start whitespace-normal"
            >
              {tab.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent
            key={tab.value}
            value={tab.value}
            className="min-w-0 rounded-[22px] border border-border bg-card p-5 sm:p-6"
          >
            <tab.component />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
