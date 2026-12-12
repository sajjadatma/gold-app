import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Link2, Unplug } from "lucide-react"
import { useEffect, useState } from "react"
import { PublishingService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/social/")({
  component: SocialPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Social - Jewelry Brand Studio",
          "شبکه اجتماعی - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function SocialPage() {
  const { brand } = useBrand()
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t } = useI18n()
  const [accountId, setAccountId] = useState("")
  const [accountName, setAccountName] = useState("")
  const [token, setToken] = useState("")

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["social", brand?.id],
    queryFn: async () =>
      (
        await PublishingService.readConnection({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  useEffect(() => {
    if (data) {
      setAccountId(data.external_account_id ?? "")
      setAccountName(data.account_name ?? "")
    }
  }, [data])

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["social", brand?.id] })
  }

  const connect = useMutation({
    mutationFn: async () =>
      PublishingService.connectSocial({
        path: { brand_id: brand?.id ?? "" },
        body: {
          external_account_id: accountId,
          account_name: accountName,
          access_token: token || null,
        },
      }),
    onSuccess: async () => {
      setToken("")
      await refresh()
      showSuccessToast(t("Instagram connection saved"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const disconnect = useMutation({
    mutationFn: async () =>
      PublishingService.disconnectSocial({
        path: { brand_id: brand?.id ?? "" },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Instagram disconnected"))
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />
  if (isLoading)
    return (
      <p className="text-sm text-muted-foreground">
        {t("Loading connection...")}
      </p>
    )

  const isOwner = brand.role === "owner"
  const connected = data?.status === "connected"

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title={t("Instagram")}
        subtitle={t(
          "Connect a professional account to publish approved single-image feed posts.",
        )}
      />

      {/* Connection status strip */}
      <div
        className={cn(
          "anim flex items-center gap-4 rounded-[14px] border p-5",
          connected
            ? "border-success/30 bg-success/10"
            : "border-border bg-card",
        )}
      >
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full",
            connected ? "bg-success/15" : "bg-primary/10",
          )}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-base font-semibold text-foreground">
            {connected
              ? data?.account_name || t("Connected")
              : t("Not connected")}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {connected
              ? `${t(data?.status ?? "")} · ${data?.external_account_id ?? ""}`
              : t(
                  "Connect to publish approved posts from this brand's account.",
                )}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize",
            connected
              ? "bg-success/15 text-success"
              : "bg-muted text-muted-foreground",
          )}
        >
          {t(data?.status ?? "disconnected")}
        </span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {t("Connection")}
            <Badge variant={connected ? "default" : "secondary"}>
              {t(data?.status ?? "disconnected")}
            </Badge>
          </CardTitle>
          <CardDescription>
            {t(
              "Tokens are stored server-side and never returned to the browser. Fake publishing is used unless the Graph provider is configured.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="account-id">{t("Instagram account id")}</Label>
              <Input
                id="account-id"
                value={accountId}
                disabled={!isOwner}
                onChange={(event) => setAccountId(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("The numeric id of the professional account.")}
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="account-name">{t("Account name")}</Label>
              <Input
                id="account-name"
                value={accountName}
                disabled={!isOwner}
                onChange={(event) => setAccountName(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("The @handle shown to your team.")}
              </p>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="token">{t("Access token")}</Label>
            <Input
              id="token"
              type="password"
              autoComplete="off"
              value={token}
              disabled={!isOwner}
              placeholder={
                connected ? t("Leave blank to keep the current token") : ""
              }
              onChange={(event) => setToken(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {t("In fake mode a token is optional.")}
            </p>
          </div>

          {isOwner ? (
            <div className="flex flex-wrap gap-2 border-t border-border pt-5">
              <Button
                onClick={() => connect.mutate()}
                disabled={!accountId.trim() || connect.isPending}
              >
                <Link2 className="mr-2 h-4 w-4" />
                {connected ? t("Update connection") : t("Connect Instagram")}
              </Button>
              {connected ? (
                <Button
                  variant="outline"
                  disabled={disconnect.isPending}
                  onClick={() => {
                    if (
                      window.confirm("Disconnect Instagram for this brand?")
                    ) {
                      disconnect.mutate()
                    }
                  }}
                >
                  <Unplug className="mr-2 h-4 w-4" /> {t("Disconnect")}
                </Button>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("Only the brand Owner can change the social connection.")}
            </p>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        {t(
          "MVP supports single-image feed posts only. Reels, stories, carousels, and scheduling are out of scope.",
        )}
      </p>
    </div>
  )
}
