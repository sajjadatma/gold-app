import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ContentService, ZarnegarService } from "@/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"
import { tehranToday } from "@/lib/tehranDate"

export function ZarnegarOverview({ brandId }: { brandId: string }) {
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
  return (
    <div className="grid min-w-0 gap-3 lg:grid-cols-3">
      <Card className="glow-top">
        <CardHeader>
          <CardTitle>{t("Today's plan")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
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
      <Card className="glow-top">
        <CardHeader>
          <CardTitle>{t("Available credits")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-2xl font-semibold">
            {credits.data ? formatNumber(credits.data.available_units) : "—"}
          </p>
          {credits.isError ? (
            <p role="alert">{t("Credits could not load.")}</p>
          ) : null}
          <Button size="sm" variant="outline" asChild>
            <Link to="/credits">{t("Credit activity")}</Link>
          </Button>
        </CardContent>
      </Card>
      <Card className="glow-top">
        <CardHeader>
          <CardTitle>{t("Ready to download")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-2xl font-semibold">
            {readyCount === undefined ? "—" : formatNumber(readyCount)}
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link to="/content">{t("Content")}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
