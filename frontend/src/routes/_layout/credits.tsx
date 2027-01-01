import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Aperture, ReceiptText, Wallet } from "lucide-react"
import { useState } from "react"
import { ZarnegarService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useBrand } from "@/hooks/useBrand"
import { useKieBalance } from "@/hooks/useKieBalance"
import { useI18n } from "@/i18n"

export const Route = createFileRoute("/_layout/credits")({
  component: CreditsPage,
})

function CreditsPage() {
  const { brand } = useBrand()
  return brand ? <Credits key={brand.id} brandId={brand.id} /> : <NoBrand />
}

function Credits({ brandId }: { brandId: string }) {
  const { language, t, formatDate, formatNumber } = useI18n()
  const [offset, setOffset] = useState(0)
  const kie = useKieBalance()
  const credits = useQuery({
    queryKey: ["credits", brandId, offset],
    queryFn: async () =>
      (
        await ZarnegarService.readCredits({
          path: { brand_id: brandId },
          query: { offset },
        })
      ).data,
    staleTime: 0,
  })
  const data = credits.data
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        icon={Wallet}
        actions={
          <Button asChild variant="outline">
            <Link to="/studio">
              <Aperture />
              {t("Open the Studio")}
            </Link>
          </Button>
        }
        title={t("Studio credits")}
        subtitle={t("The cost depends on image count and resolution.")}
      />
      {kie.enabled && (
        <Card className="bg-linear-to-br from-secondary/80 to-card">
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>
                {language === "fa"
                  ? "موجودی مشترک تولید تصویر"
                  : "Shared image balance"}
              </strong>
              <p className="text-sm text-muted-foreground">
                {language === "fa"
                  ? "برای مدیر کل، فقط موجودی مشترک ملاک تولید تصویر است."
                  : "Only the shared balance applies to administrator image requests."}
              </p>
            </div>
            <span
              role="status"
              className="text-3xl font-extrabold tabular-nums text-primary [overflow-wrap:anywhere] @xl:text-5xl"
            >
              {kie.loading
                ? "…"
                : kie.value === undefined
                  ? t("Balance unavailable")
                  : formatNumber(Math.floor(kie.value)) +
                    (language === "fa" ? " زر" : " Zar")}
            </span>
          </CardContent>
        </Card>
      )}
      {credits.isPending ? <p role="status">{t("Loading...")}</p> : null}
      {credits.isError ? (
        <p role="alert">{t("Credits could not load.")}</p>
      ) : null}
      {data ? (
        <>
          {!kie.enabled && (
            <>
              <div className="grid gap-3 @2xl:grid-cols-3 [&_[data-slot=card]]:gap-3 [&_[data-slot=card]]:py-5">
                {(
                  [
                    [
                      "Available credits",
                      data.available_units,
                      "Ready for new images",
                    ],
                    [
                      "Used credits",
                      data.used_units,
                      "Consumed by completed images",
                    ],
                    ["Starting credits", data.starting_units, "Pilot balance"],
                  ] as const
                ).map(([label, value, caption]) => (
                  <Card key={label}>
                    <CardHeader>
                      <CardTitle className="text-sm">{t(label)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-extrabold tabular-nums text-primary">
                        {formatNumber(value)} زر
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {t(caption)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {t(
                  "Estimated credits are reserved until processing finishes. Unused credits are released.",
                )}
              </p>
            </>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ReceiptText aria-hidden className="size-5 text-primary" />
                {t("Credit activity")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.activity.length === 0 ? (
                <p className="text-muted-foreground">
                  {t("No credit activity yet.")}
                </p>
              ) : null}
              <ul className="divide-y">
                {data.activity.map((row) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                    key={row.generation_id}
                  >
                    <div>
                      <Link
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                        to="/studio/generations/$id"
                        params={{ id: row.generation_id }}
                      >
                        {t("Successful image generation")}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(row.recorded_at, {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Tehran",
                        })}
                      </p>
                    </div>
                    <bdi>{formatNumber(row.units)} زر</bdi>
                  </li>
                ))}
              </ul>
              {offset > 0 || data.activity.length === 20 ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={offset === 0 || credits.isFetching}
                    onClick={() => setOffset(offset - 20)}
                  >
                    {t("Previous")}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={data.activity.length < 20 || credits.isFetching}
                    onClick={() => setOffset(offset + 20)}
                  >
                    {t("Next")}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
