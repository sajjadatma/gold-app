import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ChevronRight, Download, FileCheck2 } from "lucide-react"
import { ContentService } from "@/client"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"

export function ZarnegarOverview({
  brandId,
  hideMetrics = false,
}: {
  brandId: string
  hideMetrics?: boolean
}) {
  const { t, formatNumber } = useI18n()
  const path = { brand_id: brandId }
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
        <div className="apple-card divide-y rounded-[22px] bg-card px-4">
          {[
            {
              label: "Pending review",
              count: pending.length,
              icon: FileCheck2,
              draft: pending[0],
            },
            {
              label: "Ready to download",
              count: readyCount,
              icon: Download,
              draft: undefined,
            },
          ].map(({ label, count, icon: Icon, draft }) => (
            <Link
              key={label}
              className="group flex min-h-16 items-center gap-3 text-sm font-semibold hover:text-primary focus-visible:outline-ring"
              {...(draft
                ? { to: "/content/$id" as const, params: { id: draft.id } }
                : { to: "/content" as const })}
            >
              <Icon className="size-5 text-muted-foreground" />
              {t(label)}
              <strong className="ms-auto text-lg tabular-nums">
                {drafts.data && count !== undefined ? formatNumber(count) : "—"}
              </strong>
              <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" />
            </Link>
          ))}
        </div>
      )}
      <div className="col-span-full min-w-0 space-y-4">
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
            <span className="min-w-0 truncate">
              {unfinished[0].caption || t("Content draft")}
            </span>
            <strong className="ms-auto max-w-[42%] text-sm text-primary">
              {t("Continue working")}
            </strong>
          </Link>
        )}
        {!hideMetrics && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{t("Recent creations")}</h2>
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
                  <p className="min-w-0 truncate">
                    {d.caption || t("Content draft")}
                  </p>
                  <p className="text-sm text-muted-foreground">{t(d.status)}</p>
                </Link>
              ))}
              {!recent.length && drafts.isSuccess && (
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
      </div>
    </>
  )
}
