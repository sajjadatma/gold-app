import { useMutation, useQuery } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import {
  Camera,
  Gem,
  ImagePlus,
  Package,
  PartyPopper,
  Sun,
  Trash2,
  User,
} from "lucide-react"
import { useRef, useState } from "react"

import {
  BrandImportService,
  BrandModelsService,
  type GenerationCreate,
  GenerationsService,
  ProductsService,
} from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { CreationSteps } from "@/components/Generations/CreationSteps"
import { GeneratingNotice } from "@/components/Generations/GeneratingNotice"
import { ProductImage } from "@/components/Products/ProductImage"
import { PageHeader } from "@/components/Shell/PageHeader"
import { AttachToProductDialog } from "@/components/Studio/AttachToProductDialog"
import { LibraryImagePickerDialog } from "@/components/Studio/LibraryImagePickerDialog"
import { ProductPickerDialog } from "@/components/Studio/ProductPickerDialog"
import { SelectedProductCard } from "@/components/Studio/SelectedProductCard"
import { StudioDropzone } from "@/components/Studio/StudioDropzone"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/studio/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { product?: string; source?: string } => ({
    product: typeof search.product === "string" ? search.product : undefined,
    source: typeof search.source === "string" ? search.source : undefined,
  }),
  component: StudioPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Studio - Jewelry Brand Studio",
          "استودیو - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const STYLES = [
  ["Studio", "studio", Camera, ""],
  ["Lifestyle", "campaign", Sun, "Natural daylight, warm lifestyle setting."],
  [
    "Luxury",
    "studio",
    Gem,
    "Luxury editorial, dark velvet background and soft rim light.",
  ],
  [
    "Campaign",
    "campaign",
    PartyPopper,
    "Editorial campaign, sculptural composition.",
  ],
  ["on_model", "on_model", User, ""],
] as const

function StudioPage() {
  const { brand } = useBrand()
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()
  const { t, formatDate } = useI18n()
  const search = Route.useSearch()
  const isOwner = brand?.role === "owner"
  const [preset, setPreset] = useState("Studio")
  const [mode, setMode] = useState<GenerationCreate["mode"]>("studio")
  const [aspectRatio, setAspectRatio] =
    useState<NonNullable<GenerationCreate["aspect_ratio"]>>("4:5")
  const [modelId, setModelId] = useState("")
  const [notes, setNotes] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [attachOpen, setAttachOpen] = useState(false)

  // Standalone draft source: a directly uploaded or library-picked photo.
  // product drafts are driven by the ?product= search param.
  const [standaloneImageId, setStandaloneImageId] = useState(
    !search.product && search.source ? search.source : "",
  )
  const clearStandalone = () => {
    setStandaloneImageId("")
    if (search.source && !search.product) {
      void navigate({ to: "/studio", search: {} })
    }
  }
  const pickStandalone = (imageId: string) => {
    setStandaloneImageId(imageId)
    if (search.product) {
      // Leave the product workflow entirely.
      void navigate({ to: "/studio", search: { source: imageId } })
    }
  }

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

  const { data: models } = useQuery({
    queryKey: ["models", brand?.id],
    queryFn: async () =>
      (
        await BrandModelsService.readModels({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const { data: profile } = useQuery({
    queryKey: ["profile", brand?.id],
    queryFn: async () => {
      try {
        return (
          await BrandImportService.readLatestProfile({
            path: { brand_id: brand?.id ?? "" },
          })
        ).data
      } catch {
        // No profile yet (404): standalone generation still works with
        // neutral defaults, product generation requires activation.
        return null
      }
    },
    enabled: Boolean(brand),
    retry: false,
  })
  const profileActive = profile?.status === "active"

  const { data: generations } = useQuery({
    queryKey: ["generations", brand?.id],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
    refetchInterval: (query) =>
      query.state.data?.data.some(
        (g) => g.status === "queued" || g.status === "processing",
      )
        ? 3000
        : false,
  })

  const pieces = products?.data.filter((p) => p.status === "active") ?? []
  const selectedProduct = pieces.find((p) => p.id === search.product)
  const activeProductImages =
    selectedProduct?.images.filter((i) => !i.retired) ?? []
  const productPhoto =
    activeProductImages.find((i) => i.id === search.source) ??
    activeProductImages.find((i) => i.is_primary) ??
    activeProductImages[0]

  const standalonePhoto = standaloneImageId
  const photoId = selectedProduct
    ? (productPhoto?.id ?? null)
    : standalonePhoto || null
  const canGenerate =
    Boolean(photoId) && (mode !== "on_model" || Boolean(modelId))
  const productNeedsProfile = Boolean(selectedProduct) && !profileActive

  const clientRequestIdRef = useRef(crypto.randomUUID())
  const create = useMutation({
    mutationFn: async () => {
      if (!brand) throw new Error(t("No brand selected"))
      if (!photoId)
        throw new Error(t("Select a source image before generating"))
      const styleNotes = [
        STYLES.find((style) => style[0] === preset)?.[3],
        notes,
      ]
        .filter(Boolean)
        .join(" ")
      return (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: {
            product_id: selectedProduct?.id ?? null,
            mode,
            aspect_ratio: aspectRatio,
            brand_model_id: mode === "on_model" ? modelId || null : null,
            source_image_id: photoId,
            style_notes: styleNotes,
            client_request_id: clientRequestIdRef.current,
          },
        })
      ).data
    },
    onSuccess: (generation) => {
      // A fresh identity for the next attempt.
      clientRequestIdRef.current = crypto.randomUUID()
      navigate({
        to: "/studio/generations/$id",
        params: { id: generation.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />

  const readyModels = (models?.data ?? []).filter(
    (model) => model.status === "ready",
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("AI photography studio")}
        subtitle={t(
          "Start from a photo. Product registration is always optional.",
        )}
      />

      <div className="max-w-[1440px]">
        <CreationSteps step={photoId ? 2 : 1} />
      </div>
      <div className="grid max-w-[1440px] grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className={photoId ? "min-w-0 space-y-4" : "contents"}>
          <div className="min-w-0 space-y-4">
            {/* Source: dropzone → standalone preview → selected product */}
            {selectedProduct ? (
              <SelectedProductCard
                brandId={brand.id}
                product={selectedProduct}
                onChange={() => setPickerOpen(true)}
                onClear={() => void navigate({ to: "/studio", search: {} })}
              />
            ) : standalonePhoto ? (
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary">{t("Standalone photo")}</Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setLibraryOpen(true)}
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span className="sr-only sm:not-sr-only">
                        {t("Change photo")}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearStandalone}
                      aria-label={t("Remove photo")}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only sm:not-sr-only">
                        {t("Remove photo")}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <StudioDropzone
                brandId={brand.id}
                onUploaded={pickStandalone}
                onPickProduct={() => setPickerOpen(true)}
                onPickLibrary={() => setLibraryOpen(true)}
              />
            )}

            {/* Secondary product actions never block generation */}
            {standalonePhoto && !selectedProduct ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link
                    to="/products/new"
                    search={{ from_image: standalonePhoto }}
                  >
                    <ImagePlus className="h-4 w-4" /> {t("Register as product")}
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAttachOpen(true)}
                >
                  <Package className="h-4 w-4" /> {t("Attach to product")}
                </Button>
              </div>
            ) : null}

            {selectedProduct && !productPhoto ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                {t(
                  "This product has no source photo yet. Add one from the product page.",
                )}{" "}
                <Link
                  className="underline"
                  to="/products/$id"
                  params={{ id: selectedProduct.id }}
                  search={{ tab: "photos" }}
                >
                  {t("Add a photo")}
                </Link>
              </p>
            ) : null}
          </div>
          <Card className="relative min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>{t("Creative settings")}</CardTitle>
              <CardDescription>
                {t("Source fidelity is prioritized over creative changes.")}
              </CardDescription>
            </CardHeader>
            <CardContent
              className="grid gap-4"
              inert={create.isPending || undefined}
              aria-busy={create.isPending}
            >
              {productNeedsProfile ? (
                <p className="rounded-md border border-warning/40 bg-warning/5 p-3 text-sm text-warning">
                  {t(
                    "Product generations use the active brand profile. Activate one first.",
                  )}{" "}
                  {isOwner ? (
                    <Link className="underline" to="/brand/import">
                      {t("Set up brand profile")}
                    </Link>
                  ) : null}
                </p>
              ) : null}
              <fieldset>
                <legend className="mb-2 font-medium">
                  {t("Photography style")}
                </legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
                  {STYLES.map(([label, value, Icon]) => (
                    <button
                      key={label}
                      className="choice"
                      type="button"
                      aria-pressed={preset === label}
                      onClick={() => {
                        setMode(value)
                        setPreset(label)
                      }}
                    >
                      <Icon size={22} />
                      {t(label)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 font-medium">
                  {t("Aspect ratio")}
                </legend>
                <div className="grid grid-cols-4 gap-2">
                  {(["1:1", "4:5", "9:16", "16:9"] as const).map((ratio) => (
                    <button
                      key={ratio}
                      className="choice"
                      type="button"
                      aria-pressed={aspectRatio === ratio}
                      onClick={() => setAspectRatio(ratio)}
                    >
                      <span className="grid size-8 place-items-center">
                        <span
                          className="rounded-sm border-2 border-current"
                          style={{
                            aspectRatio: ratio.replace(":", "/"),
                            ...(ratio === "16:9"
                              ? { width: 30 }
                              : { height: 26 }),
                          }}
                        />
                      </span>
                      <bdi dir="ltr">{ratio}</bdi>
                    </button>
                  ))}
                </div>
              </fieldset>
              {mode === "on_model" ? (
                <div className="grid gap-2">
                  <Label htmlFor="model">{t("Brand model")}</Label>
                  <Select value={modelId} onValueChange={setModelId}>
                    <SelectTrigger id="model">
                      <SelectValue placeholder={t("Select a ready model")} />
                    </SelectTrigger>
                    <SelectContent>
                      {readyModels.map((model) => (
                        <SelectItem key={model.id} value={model.id}>
                          {model.name} ({t(model.type)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {readyModels.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {t("No ready models. Create and prepare a model first.")}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <details>
                <summary className="py-3">{t("Advanced settings")}</summary>
                <div className="grid gap-2">
                  <Label htmlFor="notes">{t("Style notes (optional)")}</Label>
                  <Textarea
                    id="notes"
                    maxLength={420}
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder={t("e.g. keep the background warm ivory")}
                  />
                </div>
              </details>
              {create.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {t(
                    "Generation failed. Check your credits and connection, then retry.",
                  )}
                </p>
              )}
              <div className="action-dock flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {t("One credit per successful image")}
                </span>
                <LoadingButton
                  onClick={() => create.mutate()}
                  loading={create.isPending}
                  disabled={!canGenerate || productNeedsProfile}
                >
                  <Camera className="me-2 h-4 w-4" />
                  {t("Generate image")}
                </LoadingButton>
              </div>
            </CardContent>
            {create.isPending ? (
              <div className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-card/85 p-4 backdrop-blur-sm">
                <GeneratingNotice label={t("Generating your image")} />
              </div>
            ) : null}
          </Card>
        </div>

        <div className={photoId ? "space-y-3" : "col-span-full space-y-3"}>
          {photoId ? (
            <div className="grid min-h-44 place-items-center rounded-2xl border bg-card p-4">
              <div
                className="w-full"
                style={{
                  aspectRatio: aspectRatio.replace(":", "/"),
                  maxWidth:
                    "min(24rem, calc(52vh * " +
                    aspectRatio.replace(":", "/") +
                    "))",
                }}
              >
                <ProductImage
                  key={photoId}
                  brandId={brand.id}
                  productId={selectedProduct?.id ?? null}
                  imageId={photoId}
                  alt={selectedProduct?.name ?? t("Source photo")}
                  className="size-full rounded-xl bg-muted object-contain"
                />
              </div>
            </div>
          ) : null}
          {!profileActive && !selectedProduct ? (
            <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
              {t(
                "No active brand profile: neutral studio defaults are used. Activate a profile for your brand look.",
              )}
            </p>
          ) : null}
          <h2 className="text-lg font-semibold">{t("Recent generations")}</h2>
          {!generations?.data.length ? (
            <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
              {t("No generations yet.")}
            </p>
          ) : (
            <div className="divide-y rounded-lg border">
              {generations.data.slice(0, 8).map((generation) => (
                <Link
                  key={generation.id}
                  to="/studio/generations/$id"
                  params={{ id: generation.id }}
                  className="flex items-center justify-between gap-3 p-3 hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium capitalize">
                      {t(generation.mode)} · {generation.aspect_ratio}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {generation.product_id
                        ? (pieces.find((p) => p.id === generation.product_id)
                            ?.name ?? "")
                        : t("Standalone")}{" "}
                      ·{" "}
                      {formatDate(generation.created_at, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                  <Badge
                    variant={
                      generation.status === "completed"
                        ? "default"
                        : generation.status === "failed"
                          ? "destructive"
                          : "secondary"
                    }
                    className="capitalize"
                  >
                    {t(generation.status)}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <ProductPickerDialog
        open={pickerOpen}
        onOpenChange={(next) => {
          setPickerOpen(next)
        }}
        onPick={(productId) => {
          setPickerOpen(false)
          // Switching products discards standalone source state; the
          // product's own reference loads automatically.
          void navigate({ to: "/studio", search: { product: productId } })
        }}
      />
      <LibraryImagePickerDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        onPick={(imageId) => {
          setLibraryOpen(false)
          pickStandalone(imageId)
        }}
      />
      <AttachToProductDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        payload={{
          originalImageIds: standalonePhoto ? [standalonePhoto] : [],
          generatedAssetIds: [],
        }}
      />
    </div>
  )
}
