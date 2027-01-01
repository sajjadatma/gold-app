import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import {
  Aperture,
  Camera,
  Check,
  ImagePlus,
  Package,
  Plus,
  Trash2,
} from "lucide-react"
import { useRef, useState } from "react"
import {
  BrandImportService,
  BrandModelsService,
  BrandsService,
  type GenerationCreate,
  GenerationsService,
  ImagesService,
  ProductsService,
} from "@/client"
import { usePlan } from "@/components/Calendar/workflow"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { GeneratingNotice } from "@/components/Generations/GeneratingNotice"
import { PreviewCount } from "@/components/Generations/PreviewCount"
import { ProductImage } from "@/components/Products/ProductImage"
import { PageHeader } from "@/components/Shell/PageHeader"
import { AttachToProductDialog } from "@/components/Studio/AttachToProductDialog"
import { LibraryImagePickerDialog } from "@/components/Studio/LibraryImagePickerDialog"
import { ProductPickerDialog } from "@/components/Studio/ProductPickerDialog"
import { SelectedProductCard } from "@/components/Studio/SelectedProductCard"
import { StudioDropzone } from "@/components/Studio/StudioDropzone"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { useStudioPrices } from "@/hooks/useStudioPrices"
import { useI18n } from "@/i18n"
import { handleError } from "@/utils"
import { PhotoGuide } from "./PhotoGuide"
import { ScenePicker } from "./ScenePicker"
import { SmartPicker } from "./SmartPicker"
import { isScene, modeFor, type Scene, suggestions } from "./scenes"
import { useScenes } from "./useScenes"

export function StudioWorkspace({
  search,
  children,
  previous,
}: {
  search: { product?: string; source?: string }
  children?: React.ReactNode
  previous?: import("@/client").GenerationDetail
}) {
  const { brand, openStudio, isLoading, brands } = useBrand()
  const plan = usePlan()
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()
  const { t, formatDate, formatNumber } = useI18n()

  const { prefs, save } = useScenes(brand?.id)
  const saved = previous?.parameters_json.scene
  const [chosen, setChosen] = useState<Scene | undefined>(
    isScene(saved)
      ? saved
      : previous?.mode === "on_model"
        ? "model"
        : previous?.mode === "campaign"
          ? "campaign"
          : undefined,
  )
  const workspace = useMutation({
    mutationFn: openStudio,
    onError: handleError.bind(showErrorToast),
  })
  const [aspectRatio, setAspectRatio] = useState<
    NonNullable<GenerationCreate["aspect_ratio"]>
  >(
    (previous?.aspect_ratio as GenerationCreate["aspect_ratio"]) ??
      (plan.entry?.kind === "story" ? "9:16" : "4:5"),
  )
  const [selectedModel, setModelId] = useState(previous?.brand_model_id ?? "")
  const [notes, setNotes] = useState(
    String(previous?.parameters_json.style_notes ?? ""),
  )
  const [pickerOpen, setPickerOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [attachOpen, setAttachOpen] = useState(false)

  const standaloneImageId = search.product ? "" : (search.source ?? "")
  function changeSource(product?: string, source?: string) {
    const show = () =>
      void navigate({
        to: "/studio",
        search: { ...plan.search, product, source },
      })
    if (plan.entry && !plan.entry.generation_id) {
      plan.update.mutate(
        { product_id: product ?? null, source_image_id: source ?? null },
        { onSuccess: show },
      )
    } else show()
  }
  const clearStandalone = () => changeSource()
  const pickStandalone = (source: string) => changeSource(undefined, source)

  const { data: products, isLoading: productsLoading } = useQuery({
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

  const { data: models, isLoading: modelsLoading } = useQuery({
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
    queryFn: async () =>
      (
        await BrandImportService.readLatestProfile({
          path: { brand_id: brand!.id },
        })
      ).data,
    enabled: !!brand,
    retry: false,
  })
  const { data: kit, isLoading: kitLoading } = useQuery({
    queryKey: ["kit", brand?.id],
    queryFn: async () =>
      (
        await BrandsService.readBrandKit({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })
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
  const cache = useQueryClient()
  const viewKey = ["studio-views", brand?.id, selectedProduct?.id, photoId]
  const { data: choice } = useQuery<string[]>({
    queryKey: viewKey,
    enabled: false,
  })
  const available = activeProductImages
    .map((image) => image.id)
    .filter((id) => id !== photoId)
  const views = selectedProduct
    ? (choice ?? available.slice(0, 4)).filter((id) => available.includes(id))
    : (choice ?? [])
  const [pickView, setPickView] = useState(false)

  const selectViews = (ids: string[]) => {
    cache.setQueryData(viewKey, ids)
    clientRequestIdRef.current = crypto.randomUUID()
  }
  const addViews = useMutation({
    mutationFn: async (files: File[]) => {
      if (!brand || !photoId || files.length > 4 - views.length)
        throw new Error("limit")
      const known = new Set(activeProductImages.map((image) => image.id))
      const selected = [...views]
      for (const file of files) {
        let id: string | undefined
        if (selectedProduct) {
          const product = (
            await ProductsService.uploadProductImage({
              path: { brand_id: brand.id, product_id: selectedProduct.id },
              body: { file },
            })
          ).data
          id = [...product.images]
            .reverse()
            .find((image) => !known.has(image.id) && !image.retired)?.id
          if (id) known.add(id)
          cache.setQueryData(["product", brand.id, product.id], product)
          await cache.invalidateQueries({ queryKey: ["products", brand.id] })
        } else {
          id = (
            await ImagesService.uploadBrandImage({
              path: { brand_id: brand.id },
              body: { file },
            })
          ).data.id
          void cache.invalidateQueries({
            queryKey: ["library-standalone", brand.id],
          })
        }
        if (!id || id === photoId || selected.includes(id))
          throw new Error("duplicate")
        selected.push(id)
        selectViews([...selected])
      }
    },
    onError: () =>
      showErrorToast(
        "افزودن عکس انجام نشد. تعداد و تکراری نبودن عکس‌ها را بررسی کن.",
      ),
  })
  const readyModels = (models?.data ?? []).filter((m) => m.status === "ready")
  const modelId =
    readyModels.find((m) => m.id === selectedModel)?.id ??
    readyModels[0]?.id ??
    ""
  const recommended = suggestions(
    selectedProduct?.category,
    kit?.visual_style,
    prefs.data?.default_scene,
    !!modelId,
  )
  const scene = chosen ?? recommended[0]
  const mode = modeFor(scene)
  const recent = [
    ...new Set(
      (generations?.data ?? [])
        .map((g) => g.parameters_json.scene)
        .filter(isScene),
    ),
  ]
  const [count, setCount] = useState(1)
  const [sheet, setSheet] = useState(false)
  const { data: prices, isError: priceError } = useStudioPrices(brand?.id)
  const useSheet = Boolean(
    prices?.sheet && mode === "studio" && [4, 6, 10].includes(count) && sheet,
  )
  const cost = useSheet ? prices?.["4K"] : (prices?.["1K"] ?? 0) * count
  const canGenerate =
    (prices?.kie_ready ?? 1) > 0 &&
    !prefs.isPending &&
    !modelsLoading &&
    !kitLoading &&
    !productsLoading &&
    Boolean(cost) &&
    Boolean(photoId) &&
    (mode !== "on_model" || Boolean(modelId))

  const [classic, setClassic] = useState(Boolean(previous))
  const clientRequestIdRef = useRef(crypto.randomUUID())
  const create = useMutation({
    mutationFn: async (input?: {
      smart: import("@/client").SmartInput
      notes: string
    }) => {
      if (!brand) throw new Error(t("No brand selected"))
      if (!photoId)
        throw new Error(t("Select a source image before generating"))
      const pending = input
        ? JSON.stringify([
            "smart-start",
            brand.id,
            plan.id,
            photoId,
            views,
            input,
          ])
        : null
      const identity = pending
        ? (sessionStorage.getItem(pending) ?? crypto.randomUUID())
        : clientRequestIdRef.current
      if (pending) sessionStorage.setItem(pending, identity)
      const generation = (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: input
            ? {
                smart: input.smart,
                style_notes: input.notes,
                product_id: selectedProduct?.id,
                source_image_id: photoId,
                additional_image_ids: views,
                quoted_units: prices?.smart_preview,
                ...plan.link,
                client_request_id: identity,
              }
            : {
                product_id: selectedProduct?.id ?? null,
                preview_count: count,
                quoted_units: cost,
                sheet: useSheet,
                mode,
                aspect_ratio: aspectRatio,
                brand_model_id: mode === "on_model" ? modelId || null : null,
                source_image_id: photoId,
                additional_image_ids: views,
                scene,
                style_notes: notes,
                ...plan.link,
                client_request_id: identity,
              },
        })
      ).data
      if (pending) sessionStorage.removeItem(pending)
      return generation
    },
    onSuccess: (generation) => {
      // A fresh identity for the next attempt.
      clientRequestIdRef.current = crypto.randomUUID()

      void cache.invalidateQueries({ queryKey: ["planner", brand?.id] })
      navigate({
        search: plan.search,
        to: "/studio/generations/$id",
        params: { id: generation.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand)
    return isLoading || brands.length ? (
      <p role="status">در حال بارگذاری…</p>
    ) : (
      <Button disabled={workspace.isPending} onClick={() => workspace.mutate()}>
        شروع با عکس
      </Button>
    )

  return (
    <div className="@container mx-auto w-full max-w-[90rem] space-y-6">
      <PageHeader
        icon={Aperture}
        title={t("AI photography studio")}
        actions={
          previous ? (
            <Button asChild variant="outline">
              <Link to="/studio">{t("New generation")}</Link>
            </Button>
          ) : !/^studio-[a-f0-9]{32}$/.test(brand.slug) && !photoId ? (
            <Button
              variant="outline"
              disabled={workspace.isPending}
              onClick={() => workspace.mutate()}
            >
              {t("Start without a brand")}
            </Button>
          ) : undefined
        }
      />
      <div className="grid min-w-0 items-start gap-6 @[50rem]:grid-cols-[minmax(0,1.15fr)_minmax(21rem,1fr)]">
        <section
          className={
            children
              ? "min-w-0"
              : "min-w-0 space-y-3 @[50rem]:sticky @[50rem]:top-28"
          }
        >
          {children ?? (
            <fieldset
              className="min-w-0 space-y-3"
              disabled={
                plan.update.isPending || addViews.isPending || create.isPending
              }
            >
              {/* Source: dropzone → standalone preview → selected product */}
              {selectedProduct ? (
                <SelectedProductCard
                  brandId={brand.id}
                  product={selectedProduct}
                  onChange={() => setPickerOpen(true)}
                  onClear={clearStandalone}
                />
              ) : standalonePhoto ? (
                <div className="apple-card rounded-[22px] bg-card p-3">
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
                  onUploaded={(source, extras) => {
                    cache.setQueryData(
                      ["studio-views", brand.id, undefined, source],
                      extras,
                    )
                    void cache.invalidateQueries({
                      queryKey: ["library-standalone", brand.id],
                    })
                    pickStandalone(source)
                  }}
                  onPickProduct={() => setPickerOpen(true)}
                  onPickLibrary={() => setLibraryOpen(true)}
                />
              )}

              {photoId && (
                <section
                  dir="rtl"
                  className="grid min-w-0 gap-3 rounded-2xl border bg-card p-3 sm:p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">عکس‌های مرجع</h2>
                    <span className="text-xs text-muted-foreground">
                      نماهای کمکی اختیاری‌اند
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {selectedProduct
                      ? "برای تغییر عکس اصلی روی عکس بزن. نماهای کمکی را با تیک انتخاب کن."
                      : "از همین محصول عکس‌های بیشتری اضافه کن. برای تغییر نمای اصلی روی عکس بزن."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(selectedProduct
                      ? activeProductImages.map((image) => image.id)
                      : [photoId, ...views]
                    ).map((id, index) => {
                      const main = id === photoId
                      const selected = views.includes(id)
                      const label =
                        "نمای کمکی " +
                        formatNumber(
                          available.indexOf(id) >= 0
                            ? available.indexOf(id) + 1
                            : index,
                        )
                      const thumb = (
                        <ProductImage
                          key={id}
                          brandId={brand.id}
                          productId={selectedProduct?.id}
                          imageId={id}
                          className="size-full object-contain"
                          alt=""
                        />
                      )
                      const toggle = () =>
                        selectViews(
                          selected
                            ? views.filter((view) => view !== id)
                            : [...views, id],
                        )
                      return (
                        <div key={id} className="w-[4.5rem]">
                          <button
                            type="button"
                            aria-label={"عکس " + formatNumber(index + 1)}
                            aria-pressed={main}
                            className="block size-[4.5rem] cursor-pointer overflow-hidden rounded-xl border-2 border-transparent bg-muted aria-pressed:border-primary focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => {
                              if (main) return
                              const extras = [
                                photoId,
                                ...views.filter((v) => v !== id),
                              ].slice(0, 4)
                              cache.setQueryData(
                                [
                                  "studio-views",
                                  brand.id,
                                  selectedProduct?.id,
                                  id,
                                ],
                                extras,
                              )
                              changeSource(selectedProduct?.id, id)
                            }}
                          >
                            {thumb}
                          </button>
                          {main ? (
                            <span className="flex h-11 items-center justify-center text-xs font-bold text-primary">
                              اصلی
                            </span>
                          ) : (
                            <button
                              type="button"
                              aria-label={label}
                              aria-pressed={selected}
                              disabled={!selected && views.length === 4}
                              onClick={toggle}
                              className="flex h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-lg text-xs disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span
                                className={
                                  selected
                                    ? "rounded bg-primary text-primary-foreground"
                                    : "rounded border border-muted-foreground"
                                }
                              >
                                <Check
                                  className={
                                    selected ? "size-4" : "invisible size-3.5"
                                  }
                                />
                              </span>
                              کمکی
                            </button>
                          )}
                        </div>
                      )
                    })}
                    {views.length < 4 && (
                      <label className="relative flex min-h-16 self-start cursor-pointer items-center justify-center gap-1 rounded-xl border border-dashed px-3 text-sm hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
                        <Plus className="size-4" />
                        {addViews.isPending ? "در حال افزودن…" : "افزودن نما"}
                        <input
                          className="sr-only"
                          type="file"
                          aria-label="افزودن نمای کمکی"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const files = Array.from(e.target.files ?? [])
                            e.target.value = ""
                            if (files.length > 4 - views.length)
                              showErrorToast(
                                "حداکثر " +
                                  formatNumber(4 - views.length) +
                                  " عکس دیگر انتخاب کن.",
                              )
                            else if (files.length) addViews.mutate(files)
                          }}
                        />
                      </label>
                    )}
                    {!selectedProduct && views.length < 4 && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setPickView(true)}
                      >
                        از کتابخانه
                      </Button>
                    )}
                  </div>
                  {views.length === 4 && (
                    <p className="text-xs text-muted-foreground">
                      ۵ عکس انتخاب شده. برای جایگزینی، یکی از نماهای کمکی را
                      بردار.
                    </p>
                  )}
                  <PhotoGuide
                    category={selectedProduct?.category}
                    count={1 + views.length}
                  />
                </section>
              )}
              {photoId ? (
                <div className="grid min-h-64 place-items-center rounded-2xl border bg-muted/40 p-4">
                  <div
                    className="w-full"
                    style={{
                      aspectRatio: (classic ? aspectRatio : "1:1").replace(
                        ":",
                        "/",
                      ),
                      maxWidth:
                        "min(32rem, calc(58vh * " +
                        (classic ? aspectRatio : "1:1").replace(":", "/") +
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
              {/* Secondary product actions never block generation */}
              {standalonePhoto && !selectedProduct ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to="/products/new"
                      search={{
                        from_image: standalonePhoto,
                        from_views: views.length ? views : undefined,
                      }}
                    >
                      <ImagePlus className="h-4 w-4" />{" "}
                      {t("Register as product")}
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
            </fieldset>
          )}
        </section>
        <Card
          id="studio-settings"
          tabIndex={-1}
          className="scroll-mt-28 relative min-w-0 gap-4 rounded-[22px]"
        >
          <CardContent
            className="grid min-w-0 grid-cols-1 gap-3"
            inert={
              plan.update.isPending ||
              create.isPending ||
              addViews.isPending ||
              undefined
            }
            aria-busy={create.isPending}
          >
            {kit &&
            profile?.status === "active" &&
            (profile.profile_json.kit ||
              (Array.isArray(profile.profile_json.colors) &&
                profile.profile_json.colors.length > 0)) ? (
              <Link
                to="/brand/profile"
                className="flex min-h-11 items-center gap-2 rounded-xl bg-muted/50 px-3 text-sm"
              >
                <span className="flex shrink-0 gap-1">
                  {[kit.primary, kit.secondary, kit.background].map(
                    (color, i) => (
                      <span
                        key={["primary", "secondary", "background"][i]}
                        className="size-4 rounded-full border"
                        style={{ backgroundColor: color }}
                      />
                    ),
                  )}
                </span>
                <span>رنگ‌های برند فعال‌اند</span>
                <span className="ms-auto text-primary">ویرایش</span>
              </Link>
            ) : null}
            {!classic ? (
              <SmartPicker
                key={photoId}
                ready={Boolean(photoId)}
                category={selectedProduct?.category}
                preview={prices?.smart_preview}
                final={prices?.smart_final}
                disabled={
                  priceError ||
                  (prices?.kie_ready ?? 1) <= 0 ||
                  prices?.smart_preview === 0
                }
                submit={(smart, notes) => create.mutate({ smart, notes })}
                classic={() => setClassic(true)}
              />
            ) : (
              <>
                {!previous && (
                  <Button variant="ghost" onClick={() => setClassic(false)}>
                    بازگشت به پیشنهادهای هوشمند
                  </Button>
                )}
                <ScenePicker
                  key={brand.id}
                  scene={scene}
                  select={setChosen}
                  recommended={recommended}
                  recent={recent}
                  preferences={prefs.data}
                  category={selectedProduct?.category}
                  change={(v) => {
                    setChosen(scene)
                    save.mutate(v)
                  }}
                  busy={save.isPending}
                  error={save.isError || prefs.isError}
                />
                <fieldset>
                  <legend className="mb-2 font-medium">
                    {t("Aspect ratio")}
                  </legend>
                  <div className="grid grid-cols-4 gap-2">
                    {(["4:5", "9:16", "1:1", "16:9"] as const).map((ratio) => (
                      <button
                        key={ratio}
                        className="choice cursor-pointer !flex !flex-col !gap-1 !rounded-xl !py-2 !text-xs"
                        type="button"
                        aria-pressed={aspectRatio === ratio}
                        onClick={() => setAspectRatio(ratio)}
                      >
                        <span>
                          {
                            {
                              "1:1": "مربعی",
                              "4:5": "پست",
                              "9:16": "استوری",
                              "16:9": "افقی",
                            }[ratio]
                          }
                        </span>
                        <bdi className="text-xs" dir="ltr">
                          {ratio}
                        </bdi>
                      </button>
                    ))}
                  </div>
                </fieldset>
                {mode === "on_model" ? (
                  <div className="grid gap-2">
                    <Label htmlFor="model">{t("Brand model")}</Label>
                    <Link
                      to="/models"
                      className="text-sm text-primary underline underline-offset-4"
                    >
                      {t("Manage models")}
                    </Link>
                    <Select
                      value={modelId}
                      onValueChange={setModelId}
                      disabled={modelsLoading || readyModels.length === 0}
                    >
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

                <details className="border-y pb-4">
                  <summary className="cursor-pointer py-3 text-sm font-medium">
                    {t("Advanced settings")}
                  </summary>

                  <div className="grid gap-2 pt-2">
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

                  {prices && (
                    <PreviewCount
                      count={count}
                      limit={prices.limit}
                      onChange={(value) => {
                        setCount(value)
                        setSheet(false)
                      }}
                      disabled={create.isPending}
                    />
                  )}
                  {prices?.sheet === 1 &&
                    mode === "studio" &&
                    [4, 6, 10].includes(count) && (
                      <label className="flex gap-2">
                        <input
                          type="checkbox"
                          checked={sheet}
                          onChange={(e) => setSheet(e.target.checked)}
                        />
                        برگهٔ آزمایشی برای تصویر با پس‌زمینهٔ شفاف
                      </label>
                    )}
                </details>
                {create.isError && (
                  <p role="alert" className="text-sm text-destructive">
                    {t(
                      "Generation failed. Check your credits and connection, then retry.",
                    )}
                  </p>
                )}
                {!photoId && (
                  <p className="text-sm text-muted-foreground">
                    برای شروع، عکس یا محصول را انتخاب کنید.
                  </p>
                )}
                {cost && prices ? (
                  <p
                    role="status"
                    className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground"
                  >
                    <span>
                      {useSheet
                        ? "یک شیت 4K"
                        : "هر تصویر 1K · " + formatNumber(prices["1K"]) + " زر"}
                    </span>
                    <strong className="text-foreground">
                      مجموع {formatNumber(cost)} زر
                    </strong>
                  </p>
                ) : null}
                {prices?.kie_ready === 0 && (
                  <p role="alert">
                    موجودی زر برای تولید تصویر کافی نیست. با مدیر تماس بگیرید.
                  </p>
                )}
                {prices?.kie_ready === -1 && (
                  <p role="status">
                    دریافت موجودی سرویس ممکن نشد. دوباره بررسی می‌کنیم.
                  </p>
                )}
                {priceError && <p role="alert">دریافت هزینه ممکن نشد.</p>}
                <div className="grid [&_button]:min-h-12">
                  <LoadingButton
                    aria-label={
                      count === 1 ? t("Generate image") : t("Generate previews")
                    }
                    aria-describedby="generation-price"
                    onClick={() => create.mutate(undefined)}
                    loading={create.isPending}
                    disabled={
                      !canGenerate ||
                      previous?.status === "processing" ||
                      previous?.status === "queued"
                    }
                  >
                    <Camera className="me-2 h-4 w-4" />
                    {count === 1
                      ? t("Generate image")
                      : formatNumber(count) + " تصویر"}
                    <span id="generation-price">
                      {cost ? " · " + formatNumber(cost) + " زر" : ""}
                    </span>
                  </LoadingButton>
                </div>
              </>
            )}
          </CardContent>
          {create.isPending ? (
            <div className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-card/85 p-4 backdrop-blur-sm">
              <GeneratingNotice label={t("Generating your image")} />
            </div>
          ) : null}
        </Card>
      </div>
      <section className="min-w-0 space-y-4 border-t pt-6">
        <h2 className="text-lg font-semibold">{t("Recent generations")}</h2>
        {!generations?.data.length ? (
          <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            {t("No generations yet.")}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {generations.data.slice(0, 8).map((generation) => (
              <Link
                key={generation.id}
                to="/studio/generations/$id"
                params={{ id: generation.id }}
                className="apple-card apple-card-hover group flex min-w-0 flex-col gap-3 rounded-[18px] bg-card p-2.5 sm:flex-row sm:items-center"
              >
                <div className="grid aspect-square shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:size-20">
                  {generation.assets?.[0] ? (
                    <GeneratedImage
                      brandId={brand.id}
                      assetId={generation.assets[0].id}
                      className="size-full object-contain"
                    />
                  ) : (
                    <Camera aria-hidden />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium capitalize">
                      {generation.parameters_json.kind === "grid"
                        ? "۹ پیشنهاد"
                        : t(generation.mode)}{" "}
                      · {generation.aspect_ratio}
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
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <ProductPickerDialog
        open={pickerOpen}
        onOpenChange={(next) => {
          setPickerOpen(next)
        }}
        onPick={(productId) => {
          setPickerOpen(false)
          // Switching products discards standalone source state; the
          // product's own reference loads automatically.
          changeSource(productId)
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
      <LibraryImagePickerDialog
        open={pickView}
        onOpenChange={setPickView}
        onPick={(id) => {
          if (id === photoId || views.includes(id))
            showErrorToast("این عکس قبلاً انتخاب شده است.")
          else if (views.length < 4) selectViews([...views, id])
        }}
      />
      <AttachToProductDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        payload={{
          originalImageIds: standalonePhoto ? [standalonePhoto, ...views] : [],
          generatedAssetIds: [],
        }}
      />
    </div>
  )
}
