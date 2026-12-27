import { useMutation, useQuery } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { Camera, Gem, ImagePlus, PartyPopper, Sun, User } from "lucide-react"
import { useState } from "react"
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
import { toPersianDigits } from "@/lib/persianNumber"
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

function StudioPage() {
  const { brand } = useBrand()
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()
  const { t, formatDate, digits } = useI18n()
  const search = Route.useSearch()
  const isOwner = brand?.role === "owner"
  const [productId, setProductId] = useState(search.product ?? "")
  const [preset, setPreset] = useState("Studio")
  // Aspect ratios are values, but their digits follow the interface language.
  const ratioLabel = (ratio: string) =>
    digits === "persian" ? toPersianDigits(ratio) : ratio
  const styles = [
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
  const [mode, setMode] = useState<GenerationCreate["mode"]>("studio")
  const [aspectRatio, setAspectRatio] =
    useState<NonNullable<GenerationCreate["aspect_ratio"]>>("4:5")
  const [modelId, setModelId] = useState("")
  const [notes, setNotes] = useState("")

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
        // No profile yet (404) or a transient failure: generation stays locked.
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
  const selected = pieces.find((p) => p.id === productId)
  const photo =
    selected?.images.find((i) => i.id === search.source) ??
    selected?.images.find((i) => i.is_primary) ??
    selected?.images[0]
  const create = useMutation({
    mutationFn: async () => {
      if (!brand) throw new Error(t("No brand selected"))
      return (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: {
            product_id: productId,
            mode,
            aspect_ratio: aspectRatio,
            brand_model_id: mode === "on_model" ? modelId || null : null,
            source_image_id: photo?.id,
            style_notes: [
              styles.find((style) => style[0] === preset)?.[3],
              notes,
            ]
              .filter(Boolean)
              .join(" "),
          },
        })
      ).data
    },
    onSuccess: (generation) => {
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
    <div className="space-y-8">
      <PageHeader
        title={t("AI photography studio")}
        subtitle={t(
          "Generate branded jewelry imagery with the active brand profile.",
        )}
      />

      <CreationSteps step={photo ? 2 : 1} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {profileActive ? (
          pieces.length === 0 ? (
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>{t("Add your first product")}</CardTitle>
                <CardDescription>
                  {t(
                    "Add a jewelry piece with a clear source photo for AI photography.",
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild>
                  <Link to="/products/new">
                    <ImagePlus />
                    {t("Add your first product")}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="relative min-w-0 overflow-hidden">
              <CardHeader>
                <CardTitle>{t("New generation")}</CardTitle>
                <CardDescription>
                  {t("Source fidelity is prioritized over creative changes.")}
                </CardDescription>
              </CardHeader>
              <CardContent
                className="grid gap-4"
                inert={create.isPending || undefined}
                aria-busy={create.isPending}
              >
                <div className="grid min-w-0 gap-2">
                  <div className="flex flex-wrap items-center justify-between">
                    <Label htmlFor="product">{t("Product")}</Label>
                    <Button size="sm" variant="ghost" asChild>
                      <Link to="/products/new">
                        <ImagePlus />
                        {t("New product")}
                      </Link>
                    </Button>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(64px,1fr))] gap-2">
                    {pieces.slice(0, 4).map((piece) => {
                      const image =
                        piece.images.find((i) => i.is_primary) ??
                        piece.images[0]
                      return (
                        <button
                          type="button"
                          key={piece.id}
                          className="choice"
                          aria-pressed={productId === piece.id}
                          onClick={() => setProductId(piece.id)}
                        >
                          <span className="block h-20 w-full overflow-hidden rounded-lg">
                            {image ? (
                              <ProductImage
                                brandId={brand.id}
                                productId={piece.id}
                                imageId={image.id}
                                alt=""
                                className="size-full object-contain"
                              />
                            ) : (
                              <ImagePlus className="mx-auto mt-4" />
                            )}
                          </span>
                          <span className="w-full truncate">{piece.name}</span>
                        </button>
                      )
                    })}
                  </div>
                  <Select value={productId} onValueChange={setProductId}>
                    <SelectTrigger
                      id="product"
                      className="w-full min-w-0 [&_span]:truncate"
                    >
                      <SelectValue placeholder={t("Select a product")} />
                    </SelectTrigger>
                    <SelectContent>
                      {pieces.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} (
                          {t(
                            product.images.length === 1
                              ? "{count} source image"
                              : "{count} source images",
                            { count: product.images.length },
                          )}
                          )
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selected && !photo && (
                  <Link
                    className="underline"
                    to="/products/$id"
                    params={{ id: selected.id }}
                  >
                    {t("Add a photo")}
                  </Link>
                )}
                <fieldset>
                  <legend className="mb-2 font-medium">
                    {t("Photography style")}
                  </legend>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
                    {styles.map(([label, value, Icon]) => (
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
                        <bdi dir="ltr">{ratioLabel(ratio)}</bdi>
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
                        {t(
                          "No ready models. Create and prepare a model first.",
                        )}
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
                <div className="action-dock flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {t("One credit per successful image")}
                  </span>
                  <LoadingButton
                    onClick={() => create.mutate()}
                    loading={create.isPending}
                    disabled={!photo || (mode === "on_model" && !modelId)}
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
          )
        ) : (
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{t("Activate your brand profile")}</CardTitle>
              <CardDescription>
                {t("Source fidelity is prioritized over creative changes.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <p className="text-sm text-muted-foreground">
                {isOwner
                  ? t(
                      "Import your brand material and activate a profile to start generating.",
                    )
                  : t(
                      "Generating unlocks after the brand owner activates a brand profile.",
                    )}
              </p>
              {isOwner && (
                <Button asChild className="w-fit">
                  <Link to="/brand/import">{t("Set up brand profile")}</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          <div className="apple-card grid min-h-44 place-items-center rounded-[22px] bg-card p-4">
            {selected && photo ? (
              <div className="flex w-full flex-col items-center gap-3">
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
                    key={photo.id}
                    brandId={brand.id}
                    productId={selected.id}
                    imageId={photo.id}
                    alt={selected.name}
                    className="size-full rounded-[16px] bg-muted object-contain"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("Source photo")} · {selected.name}
                </p>
              </div>
            ) : selected && pieces.length ? (
              <div className="flex flex-col items-center gap-2 text-center">
                <p className="text-sm text-muted-foreground">
                  {t("This product has no photo yet.")}
                </p>
                <Button asChild size="sm" variant="outline">
                  <Link to="/products/$id" params={{ id: selected.id }}>
                    {t("Add a photo")}
                  </Link>
                </Button>
              </div>
            ) : (
              <p className="text-center text-muted-foreground">
                {pieces.length
                  ? t("Choose a product to begin")
                  : t("Add your first product")}
              </p>
            )}
          </div>
          <h2 className="font-heading text-lg font-bold">
            {t("Recent generations")}
          </h2>
          {!generations?.data.length ? (
            <p className="rounded-[18px] border border-dashed border-border bg-card/50 p-6 text-sm text-muted-foreground">
              {t(
                "Your generated images will appear here after you create your first image.",
              )}
            </p>
          ) : (
            <div className="apple-card divide-y divide-border/70 overflow-hidden rounded-[18px] bg-card">
              {generations.data.slice(0, 8).map((generation) => (
                <Link
                  key={generation.id}
                  to="/studio/generations/$id"
                  params={{ id: generation.id }}
                  className="flex items-center justify-between gap-3 p-3 hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium capitalize">
                      {t(generation.mode)} ·{" "}
                      {ratioLabel(generation.aspect_ratio)}
                    </p>
                    <p className="text-xs text-muted-foreground">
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
    </div>
  )
}
