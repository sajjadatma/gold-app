import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Eye, FileText, ImageIcon } from "lucide-react"

import type { GeneratedAssetPublic, GenerationPublic } from "@/client"
import { ContentService, GenerationsService, LibraryService } from "@/client"
import { Compare } from "@/components/Generations/Compare"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"

function AssetStatusBadge({ asset }: { asset: GeneratedAssetPublic }) {
  const { t } = useI18n()
  const status = asset.integrity_status
  const variant =
    status === "failed"
      ? "destructive"
      : status === "needs_review"
        ? "secondary"
        : "outline"
  return <Badge variant={variant}>{t(status)}</Badge>
}

function HistoryRow({
  brandId,
  generation,
  draftByAsset,
}: {
  brandId: string
  generation: GenerationPublic
  draftByAsset: Map<string, string | undefined>
}) {
  const { t, formatDate } = useI18n()
  const assets = generation.assets ?? []
  const primary = assets[0]
  const sourceId =
    typeof generation.parameters_json?.source_image_id === "string"
      ? (generation.parameters_json.source_image_id as string)
      : null
  const failed = generation.status === "failed"

  return (
    <li className="rounded-[14px] border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant={failed ? "destructive" : "secondary"}>
            {t(generation.status)}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {formatDate(generation.created_at, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button asChild size="sm" variant="ghost">
            <Link to="/studio/generations/$id" params={{ id: generation.id }}>
              <Eye className="mr-1 h-4 w-4" /> {t("View progress")}
            </Link>
          </Button>
          {primary && !failed ? (
            <Button asChild size="sm" variant="ghost">
              <Link
                to={
                  draftByAsset.get(primary.id)
                    ? "/content/$id"
                    : "/studio/generations/$id"
                }
                params={{
                  id: draftByAsset.get(primary.id) ?? generation.id,
                }}
              >
                <FileText className="mr-1 h-4 w-4" />
                {draftByAsset.get(primary.id)
                  ? t("Open content draft")
                  : t("Review output")}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
      {generation.error_message ? (
        <p className="mt-2 text-sm text-destructive">
          {generation.error_message}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-3">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="w-40 overflow-hidden rounded-lg border border-border"
          >
            <div className="aspect-square bg-muted">
              <GeneratedImage brandId={brandId} assetId={asset.id} />
            </div>
            <div className="flex items-center justify-between gap-1 p-2">
              <AssetStatusBadge asset={asset} />
              {sourceId ? (
                <Compare
                  brandId={brandId}
                  productId={generation.product_id}
                  imageId={sourceId}
                  assetId={asset.id}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </li>
  )
}

/**
 * Product-scoped creative history: generation requests, their assets,
 * manual-review status and links into Studio / Content Library workflows.
 * Products only link out — generation and approval stay owned by their
 * respective modules.
 */
export function ProductCreativeHistory({
  productId,
  sourceImageId,
}: {
  productId: string
  sourceImageId: string | null
}) {
  const { brand } = useBrand()
  const { t } = useI18n()

  const history = useQuery({
    queryKey: ["product-history", brand?.id, productId],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brand?.id ?? "" },
          query: { product_id: productId, limit: 20 },
        })
      ).data,
    enabled: Boolean(brand),
  })

  // Assets attached to this product from standalone generations: their
  // requests carry no product context, so the request history misses them.
  const attached = useQuery({
    queryKey: ["product-attached-assets", brand?.id, productId],
    queryFn: async () =>
      (
        await LibraryService.readAssets({
          path: { brand_id: brand?.id ?? "" },
          query: {
            kind: "generated",
            association: "product",
            product_id: productId,
            limit: 60,
          },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const drafts = useQuery({
    queryKey: ["drafts", brand?.id],
    queryFn: async () =>
      (await ContentService.readDrafts({ path: { brand_id: brand?.id ?? "" } }))
        .data,
    enabled: Boolean(brand),
  })

  if (history.isLoading || attached.isLoading) {
    return <Skeleton className="h-32 rounded-[14px]" />
  }
  if (history.isError || attached.isError) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("Generation history could not be loaded.")}
      </p>
    )
  }
  const generations = history.data?.data ?? []
  const generationIds = new Set(generations.map((generation) => generation.id))
  const standaloneAssets = (attached.data?.data ?? []).filter(
    (item) =>
      item.generation_request_id &&
      !generationIds.has(item.generation_request_id),
  )
  const draftByAsset = new Map<string, string | undefined>()
  for (const draft of drafts.data?.data ?? []) {
    draftByAsset.set(draft.generated_asset_id, draft.id)
  }

  if (generations.length === 0 && standaloneAssets.length === 0) {
    return (
      <div className="rounded-[14px] border border-dashed p-6 text-center">
        <ImageIcon
          className="mx-auto h-8 w-8 text-muted-foreground/60"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm text-muted-foreground">
          {t("No generated images yet.")}
        </p>
        {sourceImageId ? (
          <Button asChild size="sm" className="mt-3">
            <Link to="/studio" search={{ product: productId }}>
              {t("Create content")}
            </Link>
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      {standaloneAssets.length > 0 ? (
        <section className="grid gap-2">
          <h3 className="text-sm font-semibold text-muted-foreground">
            {t("Attached from Studio")}
          </h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {standaloneAssets.map((item) => (
              <li
                key={item.id}
                className="overflow-hidden rounded-lg border border-border"
              >
                <div className="aspect-square bg-muted">
                  <GeneratedImage brandId={brand?.id ?? ""} assetId={item.id} />
                </div>
                <div className="flex items-center justify-between gap-1 p-2">
                  <AssetStatusBadge
                    asset={
                      {
                        id: item.id,
                        integrity_status: item.integrity_status ?? "",
                      } as GeneratedAssetPublic
                    }
                  />
                  {item.generation_request_id ? (
                    <Button asChild size="sm" variant="ghost">
                      <Link
                        to="/studio/generations/$id"
                        params={{ id: item.generation_request_id }}
                      >
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">{t("View progress")}</span>
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <ul className="grid gap-3">
        {generations.map((generation) => (
          <HistoryRow
            key={generation.id}
            brandId={brand?.id ?? ""}
            generation={generation}
            draftByAsset={draftByAsset}
          />
        ))}
      </ul>
    </div>
  )
}
