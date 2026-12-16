import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { FileText, Trash2 } from "lucide-react"
import { useState } from "react"
import { ContentService, GenerationsService, ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"
import { cn } from "@/lib/utils"
import { handleError } from "@/utils"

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
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const queryClient = useQueryClient()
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

  const removeImage = useMutation({
    mutationFn: async (assetId: string) => {
      if (!brand) throw new Error(t("No brand selected"))
      await GenerationsService.deleteGeneratedAsset({
        path: { brand_id: brand.id, asset_id: assetId },
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["generations", brand?.id],
      })
      showSuccessToast(t("Image deleted"))
    },
    onError: handleError.bind(showErrorToast),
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

  const [gallery, setGallery] = useState(false)
  const generations = useQuery({
    queryKey: ["generations", brand?.id],
    enabled: gallery && !!brand,
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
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
        title={t("Library")}
        subtitle={t("Review drafts and download approved content.")}
      />

      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <button
          type="button"
          className="choice"
          aria-pressed={!gallery}
          onClick={() => setGallery(false)}
        >
          {t("Content")}
        </button>
        <button
          type="button"
          className="choice"
          aria-pressed={gallery}
          onClick={() => setGallery(true)}
        >
          {t("Recent generations")}
        </button>
      </div>
      {gallery ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {generations.isError && (
            <QueryError onRetry={() => generations.refetch()} />
          )}
          {generations.isPending && <p role="status">{t("Loading...")}</p>}
          {generations.data?.count === 0 && <p>{t("No generations yet.")}</p>}
          {generations.data?.data.map((g) => {
            const assetId = g.assets?.[0]?.id
            return (
              <div
                key={g.id}
                className="apple-card anim flex gap-4 rounded-[22px] bg-card p-4"
              >
                <Link
                  to="/studio/generations/$id"
                  params={{ id: g.id }}
                  className="size-20 shrink-0 overflow-hidden rounded-[14px] bg-muted"
                  aria-label={productNames.get(g.product_id) ?? t("Generation")}
                >
                  {assetId ? (
                    <GeneratedImage brandId={brand.id} assetId={assetId} />
                  ) : null}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    to="/studio/generations/$id"
                    params={{ id: g.id }}
                    className="min-w-0 truncate font-medium hover:underline"
                  >
                    {productNames.get(g.product_id)} · {t(g.mode)}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(g.created_at, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    · {t(g.status)}
                  </p>
                  <div className="mt-auto pt-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (
                          assetId &&
                          window.confirm(
                            t(
                              "Delete this generated image? This cannot be undone.",
                            ),
                          )
                        )
                          removeImage.mutate(assetId)
                      }}
                      disabled={!assetId || removeImage.isPending}
                    >
                      <Trash2 className="mr-1.5 h-4 w-4" />
                      {t("Delete image")}
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <>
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
                <Button asChild>
                  <Link to="/studio">{t("Open the Studio")}</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {drafts.map((draft) => {
                const nextAction =
                  draft.status === "needs_approval"
                    ? t("Review draft")
                    : isApprovedForDownload(draft)
                      ? t("Download content")
                      : t("Continue editing")
                return (
                  <Link
                    key={draft.id}
                    to="/content/$id"
                    params={{ id: draft.id }}
                  >
                    <article className="apple-card apple-card-hover anim flex h-full gap-4 rounded-[22px] bg-card p-4">
                      <div className="size-24 shrink-0 overflow-hidden rounded-[16px] bg-muted">
                        <GeneratedImage
                          brandId={brand.id}
                          assetId={draft.generated_asset_id}
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h2 className="min-w-0 flex-1 truncate font-heading text-[16px] font-bold text-foreground">
                            {productNames.get(draft.product_id) ??
                              t("Content draft")}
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
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                          <p className="text-xs text-muted-foreground">
                            {t("Updated {date}", {
                              date: formatDate(draft.updated_at, {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }),
                            })}
                          </p>
                          <span className="text-xs font-semibold text-primary">
                            {nextAction}
                          </span>
                        </div>
                      </div>
                    </article>
                  </Link>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default ContentPage
