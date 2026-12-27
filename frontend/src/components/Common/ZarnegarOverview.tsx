import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ContentService, ZarnegarService } from "@/client"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"
import { tehranToday } from "@/lib/tehranDate"

export function ZarnegarOverview({
  brandId,
  hideMetrics = false,
}: {
  brandId: string
  hideMetrics?: boolean
}) {
  const { t, formatDate, formatNumber } = useI18n()
  const today = tehranToday()
  const path = { brand_id: brandId }
  const plan = useQuery({
    queryKey: ["planner", brandId, today, today],
    queryFn: async () =>
      (
        await ZarnegarService.listPlannerEntries({
          path,
          query: { start: today, end: today },
        })
      ).data,
  })
  const credits = useQuery({
    queryKey: ["credits", brandId, 0],
    queryFn: async () =>
      (await ZarnegarService.readCredits({ path, query: { offset: 0 } })).data,
  })
  const drafts = useQuery({
    queryKey: ["drafts", brandId],
    queryFn: async () => (await ContentService.readDrafts({ path })).data,
  })
  const readyCount = drafts.data?.data.filter(isApprovedForDownload).length
  const recent = [...(drafts.data?.data ?? [])].sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  )
  const pending = recent.filter((d) => d.status === "needs_approval")
  const unfinished = recent.filter((d) =>
    ["draft", "rejected"].includes(d.status),
  )
  return (
    <>
      {!hideMetrics && (
        <div className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-3 [&_[data-slot=card]]:gap-4 [&_[data-slot=card]]:py-5">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{t("Pending review")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[30px] leading-none font-extrabold tracking-[-0.03em]">
                {drafts.data ? formatNumber(pending.length) : "—"}
              </p>
              {pending[0] ? (
                <Button variant="outline" size="sm" asChild>
                  <Link to="/content/$id" params={{ id: pending[0].id }}>
                    {t("Continue working")}
                  </Link>
                </Button>
              ) : (
                <Link to="/content" className="text-sm underline">
                  {t("Library")}
                </Link>
              )}
            </CardContent>
          </Card>
          <Card className="order-first col-span-2 lg:col-span-1">
            <CardHeader>
              <CardTitle>{t("Today's plan")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">
                {formatDate(`${today}T12:00:00Z`, {
                  dateStyle: "full",
                  timeZone: "Asia/Tehran",
                })}
              </p>
              {plan.isError ? (
                <p role="alert">{t("Calendar could not load.")}</p>
              ) : null}
              {plan.isPending ? <p role="status">{t("Loading...")}</p> : null}
              {plan.data?.length === 0 ? (
                <p className="text-sm">{t("Nothing planned today.")}</p>
              ) : null}
              {plan.data?.length ? (
                <ul className="space-y-1">
                  {plan.data.slice(0, 3).map((row) => (
                    <li className="break-words text-sm" key={row.id}>
                      {row.title}
                    </li>
                  ))}
                </ul>
              ) : null}
              <Button size="sm" variant="outline" asChild>
                <Link to="/planner">{t("Content calendar")}</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t("Ready to download")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[30px] leading-none font-extrabold tracking-[-0.03em]">
                {readyCount === undefined ? "—" : formatNumber(readyCount)}
              </p>
              <Button size="sm" variant="outline" asChild>
                <Link to="/content">{t("Content")}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
      <Link
        to="/credits"
        className="flex min-h-11 w-fit items-center gap-2 rounded-full bg-secondary px-4 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
      >
        {t("Available credits")}{" "}
        <strong className="text-foreground">
          {credits.data ? formatNumber(credits.data.available_units) : "—"}
        </strong>{" "}
        · {t("Credit activity")}
      </Link>
      {credits.isError && <p role="alert">{t("Credits could not load.")}</p>}
      {drafts.isError && (
        <p role="alert">{t("Something went wrong. Please try again.")}</p>
      )}
      {unfinished[0] && (
        <Link
          className="apple-card apple-card-hover flex items-center gap-4 rounded-[22px] bg-card p-3.5"
          to="/content/$id"
          params={{ id: unfinished[0].id }}
        >
          <div className="size-16 shrink-0 overflow-hidden rounded-[14px]">
            <GeneratedImage
              brandId={brandId}
              assetId={unfinished[0].generated_asset_id}
            />
          </div>
          <span className="truncate">
            {unfinished[0].caption || t("Content draft")}
          </span>
          <strong className="ms-auto shrink-0 text-sm text-primary">
            {t("Continue working")}
          </strong>
        </Link>
      )}
      {!hideMetrics && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold tracking-[-0.02em]">
              {t("Recent creations")}
            </h2>
            <Link
              to="/content"
              className="text-sm font-semibold text-primary hover:underline"
            >
              {t("View all")}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {recent.slice(0, 4).map((d) => (
              <Link
                key={d.id}
                to="/content/$id"
                params={{ id: d.id }}
                className="group min-w-0 space-y-2"
              >
                <div className="apple-card aspect-[4/3] overflow-hidden rounded-[20px] bg-card transition-transform duration-200 group-hover:-translate-y-0.5">
                  <GeneratedImage
                    brandId={brandId}
                    assetId={d.generated_asset_id}
                  />
                </div>
                <p className="truncate">{d.caption || t("Content draft")}</p>
                <p className="text-sm text-muted-foreground">{t(d.status)}</p>
              </Link>
            ))}
            {!recent.length && !drafts.isPending && (
              <Link
                className="col-span-full rounded-2xl border border-dashed p-5 text-center text-muted-foreground"
                to="/studio"
              >
                {t(
                  "No content drafts yet. Generate an image in Studio, then create a draft from it.",
                )}
              </Link>
            )}
          </div>
        </>
      )}
    </>
  )
}
