import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ChevronRight, Download, FileCheck2 } from "lucide-react"
import { ContentService, type GenerationsPublic } from "@/client"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"

export function ZarnegarOverview({
  brandId,
  hideMetrics = false,
  generations,
}: {
  brandId: string
  hideMetrics?: boolean
  generations?: Pick<
    UseQueryResult<GenerationsPublic>,
    "data" | "isPending" | "isError"
  >
}) {
  const { t, formatNumber, formatDate } = useI18n()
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
  const unfinished = recent.find((d) =>
    ["draft", "rejected"].includes(d.status),
  )
  // Keep the most recent unfinished draft within reach even after newer approvals.
  const visibleDrafts = unfinished
    ? [unfinished, ...recent.filter((d) => d.id !== unfinished.id)]
    : recent
  // The API returns newest-first. Exclude contact sheets of suggested photos.
  const photos = (generations?.data?.data ?? [])
    .filter(
      (g) =>
        g.brand_id === brandId &&
        g.status === "completed" &&
        g.parameters_json.kind !== "grid" &&
        g.assets?.length,
    )
    .slice(0, 3)
  const hasActivity = !hideMetrics || photos.length > 0 || recent.length > 0
  if (!hasActivity && !drafts.isError && !generations?.isError) return null
  return (
    <section className="min-w-0 space-y-4" data-dashboard-recent>
      <div>
        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-2">
          <h2 className="text-xl font-bold">{t("Recent creations")}</h2>
          <Button asChild variant="ghost" className="px-2 text-primary">
            <Link to="/content" search={{ tab: "images", kind: "generated" }}>
              {t("Library")}
              <ChevronRight className="rtl:rotate-180" aria-hidden />
            </Link>
          </Button>
        </div>
        {photos.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {photos.map((g) => (
              <Link
                key={g.id}
                to="/studio/generations/$id"
                params={{ id: g.id }}
                className="apple-card group grid aspect-square place-items-center overflow-hidden rounded-2xl bg-card focus-visible:outline-ring"
                aria-label={
                  t("Generated image") +
                  " · " +
                  formatDate(g.created_at, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                }
              >
                <GeneratedImage
                  brandId={brandId}
                  assetId={g.assets![0].id}
                  alt=""
                  className="size-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-105"
                />
              </Link>
            ))}
          </div>
        ) : generations?.isPending ? (
          <p role="status">{t("Loading...")}</p>
        ) : (
          !generations?.isError &&
          !recent.length &&
          drafts.isSuccess && (
            <Link
              className="apple-card apple-card-hover flex items-center justify-between gap-2 rounded-[22px] bg-card p-5 text-sm text-muted-foreground"
              to="/studio"
            >
              {t("No images yet")}
              <strong className="text-primary">{t("Open AI studio")}</strong>
            </Link>
          )
        )}
      </div>
      {(drafts.isError || generations?.isError) && (
        <p role="alert">{t("Something went wrong. Please try again.")}</p>
      )}
      {(!hideMetrics || recent.length > 0) && (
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
              className="flex min-h-16 items-center gap-3 text-sm font-semibold hover:text-primary focus-visible:outline-ring"
              {...(draft
                ? { to: "/content/$id" as const, params: { id: draft.id } }
                : {
                    to: "/content" as const,
                    search: { tab: "content" as const },
                  })}
            >
              <Icon className="size-5 text-primary" />
              {t(label)}
              <strong className="ms-auto text-lg tabular-nums">
                {drafts.data && count !== undefined ? formatNumber(count) : "—"}
              </strong>
              <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" />
            </Link>
          ))}
        </div>
      )}

      {recent.length > 0 && (
        <div className="apple-card divide-y rounded-[22px] bg-card px-3">
          {visibleDrafts.slice(0, 4).map((d) => (
            <Link
              key={d.id}
              className="flex min-w-0 items-center gap-3 py-3 hover:text-primary"
              to="/content/$id"
              params={{ id: d.id }}
            >
              <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                <GeneratedImage
                  brandId={brandId}
                  assetId={d.generated_asset_id}
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {d.caption || t("Content draft")}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t(d.status)}
                </span>
              </span>
              {d.id === unfinished?.id && (
                <strong className="max-w-[38%] text-sm text-primary">
                  {t("Continue working")}
                </strong>
              )}
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
