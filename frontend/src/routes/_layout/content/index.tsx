import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import {
  Camera,
  Download,
  FileText,
  ImageIcon,
  Layers,
  Package,
  PackagePlus,
  Trash2,
} from "lucide-react"
import { useState } from "react"
import { z } from "zod"
import {
  ContentService,
  GenerationsService,
  ImagesService,
  type LibraryAssetPublic,
  LibraryService,
  ProductsService,
} from "@/client"
import { AddPlan } from "@/components/Calendar/QuickPlan"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { ImagePreview } from "@/components/Library/ImagePreview"
import { LibraryNavigation } from "@/components/Library/LibraryNavigation"
import { ProductImage } from "@/components/Products/ProductImage"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { AttachToProductDialog } from "@/components/Studio/AttachToProductDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LoadingButton } from "@/components/ui/loading-button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { isApprovedForDownload } from "@/lib/contentExport"
import { exitDelayMs } from "@/lib/motion"
import { downloadPrivateFile } from "@/lib/privateFiles"
import { cn } from "@/lib/utils"
import { handleError } from "@/utils"

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms))

export const Route = createFileRoute("/_layout/content/")({
  validateSearch: z.object({
    tab: z.enum(["images", "content"]).optional().catch(undefined),
    kind: z.enum(["all", "original", "generated"]).optional().catch(undefined),
    association: z
      .enum(["all", "product", "standalone"])
      .optional()
      .catch(undefined),
  }),
  component: LibraryPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Library - Jewelry Brand Studio",
          "کتابخانه - استودیوی برند جواهرات",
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

type LibraryFilters = {
  kind: "all" | "original" | "generated"
  association: "all" | "product" | "standalone"
}

function LibraryPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const tab = search.tab ?? "images"
  const filters: LibraryFilters = {
    kind: search.kind ?? "all",
    association: search.association ?? "all",
  }

  const setFilters = (next: Partial<LibraryFilters>) => {
    void navigate({
      to: "/content",
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        ...next,
      }),
    })
  }

  return (
    <div className="mx-auto max-w-[112rem] space-y-6">
      <PageHeader
        cover="library"
        title={t("Content library")}
        subtitle={t("Every creative asset: originals, generations and drafts.")}
        actions={
          <LibraryNavigation
            value={tab}
            onChange={(next) =>
              void navigate({
                to: "/content",
                search: { ...search, tab: next },
              })
            }
          />
        }
      />

      <div key={tab} className="panel-in">
        {tab === "images" ? (
          <LibraryImages filters={filters} onFilters={setFilters} />
        ) : (
          <ContentDrafts />
        )}
      </div>
    </div>
  )
}

export function LibraryImages({
  filters,
  onFilters,
}: {
  filters: LibraryFilters
  onFilters: (next: Partial<LibraryFilters>) => void
}) {
  const { brand } = useBrand()
  const { t, formatDate, formatNumber } = useI18n()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const queryClient = useQueryClient()
  const [attachPayload, setAttachPayload] = useState<AttachPayloadState | null>(
    null,
  )
  const [deleteTarget, setDeleteTarget] = useState<LibraryAssetPublic | null>(
    null,
  )
  const [leavingId, setLeavingId] = useState<string | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["library", brand?.id, filters],
    queryFn: async () =>
      (
        await LibraryService.readAssets({
          path: { brand_id: brand?.id ?? "" },
          query: {
            kind: filters.kind === "all" ? undefined : filters.kind,
            association: filters.association,
            limit: 100,
          },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const retireOriginal = useMutation({
    mutationFn: async (imageId: string) =>
      ImagesService.retireBrandImage({
        path: { brand_id: brand?.id ?? "", image_id: imageId },
      }),
    onSuccess: async (_data, imageId) => {
      setDeleteTarget(null)
      setLeavingId(imageId)
      await wait(exitDelayMs())
      await queryClient.invalidateQueries({ queryKey: ["library", brand?.id] })
      setLeavingId(null)
      showSuccessToast(t("Image deleted"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const removeGenerated = useMutation({
    mutationFn: async (assetId: string) => {
      if (!brand) throw new Error(t("No brand selected"))
      await GenerationsService.deleteGeneratedAsset({
        path: { brand_id: brand.id, asset_id: assetId },
      })
    },
    onSuccess: async (_data, assetId) => {
      setDeleteTarget(null)
      setLeavingId(assetId)
      await wait(exitDelayMs())
      await queryClient.invalidateQueries({ queryKey: ["library", brand?.id] })
      setLeavingId(null)
      showSuccessToast(t("Image deleted"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const deleting = retireOriginal.isPending || removeGenerated.isPending

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  const items = data?.data ?? []
  const FILTERS: {
    key: LibraryFilters["association"] | LibraryFilters["kind"]
    label: string
  }[] = [
    { key: "all", label: "All images" },
    { key: "product", label: "With product" },
    { key: "standalone", label: "Without product" },
    { key: "original", label: "Originals" },
    { key: "generated", label: "Generated" },
  ]
  const isFilterActive = (key: string) =>
    key === "all"
      ? filters.kind === "all" && filters.association === "all"
      : key === filters.kind || key === filters.association

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 @[60rem]:grid-cols-[13rem_minmax(0,1fr)]">
      <fieldset
        className="apple-card flex min-w-0 flex-wrap items-center gap-1 rounded-[22px] bg-card p-2 @[60rem]:sticky @[60rem]:top-24 @[60rem]:flex-col @[60rem]:items-stretch @[60rem]:p-3"
        aria-label={t("Image filters")}
      >
        <span aria-hidden className="hidden px-3 py-2 font-bold @[60rem]:block">
          {t("Image filters")}
        </span>
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            aria-pressed={isFilterActive(filter.key)}
            className="min-h-11 grow rounded-[14px] border border-transparent px-3 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:ring-2 aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground @[60rem]:grow-0 @[60rem]:text-start"
            onClick={() =>
              filter.key === "original" || filter.key === "generated"
                ? onFilters({ kind: filter.key, association: "all" })
                : onFilters({ association: filter.key, kind: "all" })
            }
          >
            {t(filter.label)}
          </button>
        ))}
        <p
          className="w-full px-3 py-2 text-sm text-muted-foreground @[60rem]:mt-2 @[60rem]:border-t @[60rem]:pt-4"
          aria-live="polite"
        >
          {data
            ? t(
                data.count === 1
                  ? "{count} image in the library"
                  : "{count} images in the library",
                { count: formatNumber(data.count) },
              )
            : null}
        </p>
      </fieldset>

      {isLoading ? (
        <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-4">
          {Array.from({ length: 8 }).map((_item, index) => (
            <Skeleton key={index} className="aspect-square rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={
            filters.kind !== "all" || filters.association !== "all"
              ? t("No images match your filters")
              : t("No images yet")
          }
          hint={
            filters.kind !== "all" || filters.association !== "all"
              ? t("Try a different filter or show all images.")
              : t(
                  "Upload a photo in Studio or generate from a product to see images here.",
                )
          }
          action={
            filters.kind !== "all" || filters.association !== "all" ? (
              <Button
                variant="secondary"
                onClick={() => onFilters({ kind: "all", association: "all" })}
              >
                {t("Show all images")}
              </Button>
            ) : (
              <Button asChild variant="secondary">
                <Link to="/studio">{t("Open the Studio")}</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-4">
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                "apple-card min-w-0 overflow-hidden rounded-[22px] bg-card",
                leavingId === item.id ? "anim-out" : "anim",
              )}
            >
              <div className="relative aspect-square bg-muted">
                <ImagePreview
                  caption={
                    t(
                      item.kind === "original" ? "Source photo" : "Final image",
                    ) +
                    " · " +
                    formatDate(item.created_at, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  }
                >
                  {item.kind === "original" ? (
                    <ProductImage
                      brandId={brand.id}
                      imageId={item.id}
                      alt={t("Source photo")}
                      className="size-full object-contain"
                    />
                  ) : (
                    <GeneratedImage brandId={brand.id} assetId={item.id} />
                  )}
                </ImagePreview>
                <span className="pointer-events-none absolute top-2 start-2 flex gap-1">
                  {item.kind === "original" ? (
                    <Badge variant="secondary">{t("Original")}</Badge>
                  ) : (
                    <Badge variant="outline" className="bg-card">
                      {t("Generated")}
                    </Badge>
                  )}
                </span>
              </div>
              <div className="grid gap-2 p-3">
                <p className="truncate text-xs text-muted-foreground">
                  {formatDate(item.created_at, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
                <AddPlan
                  source={
                    item.kind === "original"
                      ? { source_image_id: item.id }
                      : { asset_id: item.id }
                  }
                  title={t(
                    item.kind === "original" ? "Source photo" : "Final image",
                  )}
                />
                <div className="flex flex-wrap items-center justify-between gap-1 border-t pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 min-w-11 px-2"
                    onClick={() => {
                      if (!brand) return
                      const path =
                        item.kind === "original"
                          ? `/api/v1/brands/${brand.id}/images/${item.id}/download`
                          : `/api/v1/brands/${brand.id}/generations/assets/${item.id}/download`
                      void downloadPrivateFile(
                        path,
                        `zarnegar-${item.id}.png`,
                      ).catch(() =>
                        showErrorToast(t("Could not create the download.")),
                      )
                    }}
                    aria-label={t("Download")}
                  >
                    <Download className="h-4 w-4" />
                    <span className="sr-only">{t("Download")}</span>
                  </Button>
                  {item.kind === "generated" && item.generation_request_id ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 min-w-11 px-2"
                      asChild
                      aria-label={t("Generation details")}
                    >
                      <Link
                        to="/studio/generations/$id"
                        params={{ id: item.generation_request_id }}
                      >
                        <Layers className="h-4 w-4" />
                        <span className="sr-only">
                          {t("Generation details")}
                        </span>
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 min-w-11 px-2"
                      asChild
                      aria-label={t("Open in Studio")}
                    >
                      <Link to="/studio" search={{ source: item.id }}>
                        <Camera className="h-4 w-4" />
                        <span className="sr-only">{t("Open in Studio")}</span>
                      </Link>
                    </Button>
                  )}
                  {item.product_id ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 min-w-11 px-2"
                      asChild
                      aria-label={t("View product")}
                    >
                      <Link to="/products/$id" params={{ id: item.product_id }}>
                        <Package className="h-4 w-4" />
                        <span className="sr-only">{t("View product")}</span>
                      </Link>
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11 min-w-11 px-2"
                        onClick={() =>
                          setAttachPayload({
                            originalImageIds:
                              item.kind === "original" ? [item.id] : [],
                            generatedAssetIds:
                              item.kind === "generated" ? [item.id] : [],
                          })
                        }
                        aria-label={t("Attach to product")}
                      >
                        <PackagePlus className="h-4 w-4" />
                        <span className="sr-only">
                          {t("Attach to product")}
                        </span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11 min-w-11 px-2"
                        asChild
                        aria-label={t("Register as product")}
                      >
                        <Link
                          to="/products/new"
                          search={{
                            from_image:
                              item.kind === "original" ? item.id : undefined,
                            from_asset:
                              item.kind === "generated" ? item.id : undefined,
                          }}
                        >
                          <ImageIcon className="h-4 w-4" />
                          <span className="sr-only">
                            {t("Register as product")}
                          </span>
                        </Link>
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 min-w-11 px-2"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={t("Delete image")}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">{t("Delete image")}</span>
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {attachPayload ? (
        <AttachToProductDialog
          open={Boolean(attachPayload)}
          onOpenChange={(open) => {
            if (!open) setAttachPayload(null)
          }}
          payload={attachPayload}
        />
      ) : null}

      {deleteTarget ? (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next && !deleting) setDeleteTarget(null)
          }}
        >
          <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>{t("Delete image")}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {t("Delete this image? This cannot be undone.")}
            </p>
            <DialogFooter>
              <Button
                variant="ghost"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                {t("Cancel")}
              </Button>
              <LoadingButton
                variant="destructive"
                loading={deleting}
                onClick={() => {
                  if (deleteTarget.kind === "original") {
                    retireOriginal.mutate(deleteTarget.id)
                  } else {
                    removeGenerated.mutate(deleteTarget.id)
                  }
                }}
              >
                {t("Delete image")}
              </LoadingButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  )
}

type AttachPayloadState = {
  originalImageIds: string[]
  generatedAssetIds: string[]
}

export function ContentDrafts() {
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
    <div className="space-y-4">
      <p
        className="anim rounded-2xl border border-border/70 bg-card/60 px-4 py-3 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {t(
          approved === 1
            ? "{count} item ready to download"
            : "{count} items ready to download",
          { count: formatNumber(approved) },
        )}
      </p>

      {isLoading ? (
        <div className="grid gap-4 @[48rem]:grid-cols-2">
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
            <Button asChild variant="secondary">
              <Link to="/studio">{t("Open the Studio")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 @[48rem]:grid-cols-2">
          {drafts.map((draft) => (
            <Link key={draft.id} to="/content/$id" params={{ id: draft.id }}>
              <article
                className={cn(
                  "apple-card apple-card-hover anim flex h-full min-w-0 gap-4 rounded-[22px] bg-card p-4",
                )}
              >
                <div className="size-24 shrink-0 overflow-hidden rounded-[10px] border border-border bg-secondary">
                  <GeneratedImage
                    brandId={brand.id}
                    assetId={draft.generated_asset_id}
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-0 flex-1 truncate font-heading text-[15px] font-semibold text-foreground">
                      {productNames.get(draft.product_id ?? "") ??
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

export default LibraryPage
