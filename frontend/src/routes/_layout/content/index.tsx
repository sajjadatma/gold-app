import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { FileText } from "lucide-react"
import { ContentService, ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_layout/content/")({
  component: ContentPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Content - Jewelry Brand Studio",
          "محتوا - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-warning/15 text-warning",
  needs_approval: "bg-warning/15 text-warning",
  approved: "bg-success/15 text-success",
  published: "bg-success/15 text-success",
  rejected: "bg-destructive/15 text-destructive",
  publish_failed: "bg-destructive/15 text-destructive",
}

function ContentPage() {
  const { brand } = useBrand()
  const { t, formatDate, formatNumber } = useI18n()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["drafts", brand?.id],
    queryFn: async () =>
      (
        await ContentService.readDrafts({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const { data: products } = useQuery({
    queryKey: ["products", brand?.id],
    queryFn: async () =>
      (
        await ProductsService.readProducts({
          path: { brand_id: brand?.id ?? "" },
          query: {},
        })
      ).data,
    enabled: Boolean(brand),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />
  const productNames = new Map(
    (products?.data ?? []).map((product) => [product.id, product.name]),
  )

  const drafts = data?.data ?? []
  const approved = drafts.filter((draft) => isApprovedForDownload(draft)).length

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Content")}
        subtitle={t("Review drafts and download approved content.")}
      />

      <p className="anim -mt-2 text-sm text-muted-foreground">
        {t(
          approved === 1
            ? "{count} item ready to download"
            : "{count} items ready to download",
          { count: formatNumber(approved) },
        )}
      </p>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 rounded-[14px]" />
          <Skeleton className="h-40 rounded-[14px]" />
        </div>
      ) : !drafts.length ? (
        <EmptyState
          icon={FileText}
          title={t("No content drafts yet")}
          hint={t(
            "No content drafts yet. Generate an image in Studio, then create a draft from it.",
          )}
          action={
            <Link
              to="/studio"
              className="text-sm font-semibold text-[#a3641f] hover:underline dark:text-[#e9b44c]"
            >
              <span className="inline-flex items-center gap-1">
                {t("Open the Studio")} <span className="rtl-flip">→</span>
              </span>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {drafts.map((draft) => (
            <Link key={draft.id} to="/content/$id" params={{ id: draft.id }}>
              <article
                className={cn(
                  "anim flex h-full gap-4 rounded-[14px] border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(160,120,60,0.14)]",
                )}
              >
                <div className="size-24 shrink-0 overflow-hidden rounded-[10px] border border-border bg-secondary">
                  <GeneratedImage
                    brandId={brand.id}
                    assetId={draft.generated_asset_id}
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="min-w-0 flex-1 truncate font-heading text-[15px] font-semibold text-foreground">
                      {productNames.get(draft.product_id) ?? t("Content draft")}
                    </h2>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-3 py-0.5 text-xs font-semibold capitalize",
                        STATUS_STYLE[draft.status] ??
                          "bg-muted text-muted-foreground",
                      )}
                    >
                      {t(draft.status)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                    {draft.caption || t("No caption yet.")}
                  </p>
                  <p className="mt-auto pt-2 text-xs text-muted-foreground">
                    {t("Updated {date}", {
                      date: formatDate(draft.updated_at, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }),
                    })}
                  </p>
                </div>
              </article>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default ContentPage
