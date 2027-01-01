import useMediaQuery from "@mui/material/useMediaQuery"
import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { AxiosError } from "axios"
import {
  Languages,
  LockKeyhole,
  Settings2,
  TriangleAlert,
  UserRound,
} from "lucide-react"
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
import { getInitials } from "@/utils"

const tabsConfig = (t: (key: string) => string) => [
  {
    value: "my-profile",
    title: t("My profile"),
    icon: UserRound,
    component: UserInformation,
  },
  {
    value: "locale",
    title: t("Language & region"),
    icon: Languages,
    component: LocaleSettings,
  },
  {
    value: "password",
    title: t("Password"),
    icon: LockKeyhole,
    component: ChangePassword,
  },
  {
    value: "danger-zone",
    title: t("Danger zone"),
    icon: TriangleAlert,
    component: DeleteAccount,
  },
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
  const vertical = useMediaQuery("(min-width: 80rem)")

  if (!currentUser) {
    return null
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <EmailConfirmFromLink />
      <PageHeader
        icon={Settings2}
        actions={
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-primary"
              aria-hidden
            >
              {getInitials(currentUser.full_name || currentUser.email)}
            </span>
            <div className="min-w-0 text-sm">
              <p className="truncate font-bold">{currentUser.full_name}</p>
              <p dir="ltr" className="truncate text-muted-foreground">
                {currentUser.email}
              </p>
            </div>
          </div>
        }
        title={t("User Settings")}
        subtitle={t("Manage your account settings and preferences")}
      />

      <Tabs
        defaultValue="my-profile"
        orientation={vertical ? "vertical" : "horizontal"}
        className="gap-4 xl:grid xl:grid-cols-[13rem_minmax(0,1fr)] xl:items-start xl:gap-6"
      >
        <TabsList
          aria-label={t("User Settings")}
          className="apple-card grid h-auto w-full grid-cols-2 gap-1 rounded-[22px] bg-card p-2 md:grid-cols-4 xl:grid-cols-1 xl:items-stretch"
        >
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="min-h-11 min-w-0 justify-start gap-2 rounded-[14px] px-2 text-start text-xs whitespace-normal hover:bg-muted data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground @sm:text-sm xl:px-3"
            >
              <tab.icon aria-hidden className="hidden shrink-0 @xs:block" />
              {tab.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent
            key={tab.value}
            value={tab.value}
            className="apple-card min-w-0 rounded-[22px] bg-card p-4 sm:p-6"
          >
            <tab.component />
          </TabsContent>
        ))}
      </Tabs>
      <div className="xl:ms-[14.5rem]">
        <Preferences />
      </div>
    </div>
  )
}
