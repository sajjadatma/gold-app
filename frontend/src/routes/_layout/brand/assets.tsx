import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Download, Images, Loader2, Trash2 } from "lucide-react"
import { useState } from "react"
import { BrandImportService } from "@/client"
import { AssetThumb } from "@/components/Assets/AssetThumb"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { exitDelayMs } from "@/lib/motion"
import { downloadPrivateFile } from "@/lib/privateFiles"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/brand/assets")({
  component: AssetsPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Brand Assets - Jewelry Brand Studio",
          "دارایی‌های برند - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const assetTypes = [
  "brand_book",
  "logo",
  "font",
  "image",
  "campaign_reference",
  "pattern",
  "graphic_element",
  "design_source",
  "other",
]

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms))

function AssetsPage() {
  const { brand } = useBrand()
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t } = useI18n()
  const [filter, setFilter] = useState("all")
  const [leavingId, setLeavingId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["assets", brand?.id, filter],
    queryFn: async () =>
      (
        await BrandImportService.readAssets({
          path: { brand_id: brand?.id ?? "" },
          query: filter === "all" ? {} : { asset_type: filter },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const archive = useMutation({
    mutationFn: async (assetId: string) =>
      BrandImportService.archiveAsset({
        path: { brand_id: brand?.id ?? "", asset_id: assetId },
      }),
    onSuccess: async (_data, assetId) => {
      setLeavingId(assetId)
      await wait(exitDelayMs())
      await queryClient.invalidateQueries({ queryKey: ["assets", brand?.id] })
      setLeavingId(null)
      showSuccessToast(t("Asset removed from active use"))
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />
  const isOwner = brand.role === "owner"

  return (
    <div className="mx-auto max-w-[112rem] space-y-6">
      <PageHeader
        cover="assets"
        title={t("Brand assets")}
        subtitle={t(
          "Originals are preserved. Removing an asset only takes it out of active use.",
        )}
        actions={
          <div className="grid w-56 max-w-full gap-2">
            <Label htmlFor="asset-filter">{t("Filter by type")}</Label>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger id="asset-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All types")}</SelectItem>
                {assetTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(type.replace(/_/g, " "))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("Loading assets...")}
        </p>
      ) : !data?.data.length ? (
        <EmptyState
          icon={Images}
          title={t("No brand assets")}
          hint={
            filter === "all"
              ? t("No assets yet. Import brand material to get started.")
              : undefined
          }
          action={
            filter !== "all" ? (
              <Button variant="outline" onClick={() => setFilter("all")}>
                {t("All types")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 @lg:grid-cols-2 @[50rem]:grid-cols-3 @[68rem]:grid-cols-4 @[1440px]:grid-cols-5 @[1760px]:grid-cols-6">
          {data.data.map((asset) => (
            <div
              key={asset.id}
              className={`apple-card min-w-0 overflow-hidden rounded-[22px] bg-card ${
                leavingId === asset.id ? "anim-out" : "anim"
              }`}
            >
              <div className="aspect-square bg-muted">
                <AssetThumb brandId={brand.id} asset={asset} />
              </div>
              <div className="space-y-2 p-3">
                <p
                  className="truncate text-sm font-medium"
                  title={asset.original_filename}
                >
                  {asset.original_filename}
                </p>
                <div className="flex items-center justify-between gap-1">
                  <Badge variant="outline" className="capitalize">
                    {t(asset.asset_type.replace(/_/g, " "))}
                  </Badge>
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={downloadingId === asset.id}
                      aria-label={t("Download {name}", {
                        name: asset.original_filename,
                      })}
                      onClick={async () => {
                        setDownloadingId(asset.id)
                        try {
                          await downloadPrivateFile(
                            `/api/v1/brands/${brand.id}/assets/${asset.id}/download`,
                            asset.original_filename,
                          )
                        } catch {
                          showErrorToast(t("Could not create the download."))
                        } finally {
                          setDownloadingId(null)
                        }
                      }}
                    >
                      {downloadingId === asset.id ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                    </Button>
                    {isOwner ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={
                          archive.isPending && archive.variables === asset.id
                        }
                        aria-label={t("Archive {name}", {
                          name: asset.original_filename,
                        })}
                        onClick={() => {
                          if (
                            window.confirm(
                              t("Remove {name} from active use?", {
                                name: asset.original_filename,
                              }),
                            )
                          ) {
                            archive.mutate(asset.id)
                          }
                        }}
                      >
                        {archive.isPending && archive.variables === asset.id ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
