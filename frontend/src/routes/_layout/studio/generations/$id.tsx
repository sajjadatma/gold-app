import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { Download, FileText, ImagePlus, Loader2, RefreshCw } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { ContentService, GenerationsService, ProductsService } from "@/client"
import { AddPlan } from "@/components/Calendar/QuickPlan"
import { planSearch, usePlan } from "@/components/Calendar/workflow"
import { NoBrand } from "@/components/Common/NoBrand"
import { Compare } from "@/components/Generations/Compare"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { GeneratingNotice } from "@/components/Generations/GeneratingNotice"
import { AttachToProductDialog } from "@/components/Studio/AttachToProductDialog"
import { BrandSignature } from "@/components/Studio/BrandSignature"
import { SmartResult } from "@/components/Studio/SmartResult"
import { StudioWorkspace } from "@/components/Studio/StudioWorkspace"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useExportBranding } from "@/hooks/useExportBranding"
import { useStudioPrices } from "@/hooks/useStudioPrices"
import { pageTitle, useI18n } from "@/i18n"
import {
  type ContentExportFormat,
  downloadContentExport,
} from "@/lib/contentExport"
import { toPersianDigits } from "@/lib/persianNumber"

import { downloadPrivateFile } from "@/lib/privateFiles"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/studio/generations/$id")({
  validateSearch: planSearch,
  component: GenerationDetailPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Generation - Jewelry Brand Studio",
          "تولید - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function GenerationDetailPage() {
  const plan = usePlan()
  const { id } = Route.useParams()
  const { brand } = useBrand()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t, formatDate, digits, formatNumber } = useI18n()
  const [refineInstruction, setRefineInstruction] = useState("")
  const [attachOpen, setAttachOpen] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const clientRequestIdRef = useRef(crypto.randomUUID())

  const { data, isLoading } = useQuery({
    queryKey: ["generation", brand?.id, id],
    queryFn: async () =>
      (
        await GenerationsService.readGeneration({
          path: { brand_id: brand?.id ?? "", request_id: id },
        })
      ).data,
    enabled: Boolean(brand),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === "queued" || status === "processing" ? 2000 : false
    },
  })

  useEffect(() => {
    if (!brand || (data?.status !== "queued" && data?.status !== "processing"))
      return
    queryClient.setQueryData<string[]>(
      ["watch-generations", brand.id],
      (ids = []) => (ids.includes(id) ? ids : [...ids, id]),
    )
  }, [brand, data?.status, id, queryClient])

  const { data: product } = useQuery({
    queryKey: ["product", brand?.id, data?.product_id],
    queryFn: async () =>
      (
        await ProductsService.readProduct({
          path: {
            brand_id: brand?.id ?? "",
            product_id: data?.product_id ?? "",
          },
        })
      ).data,
    // Standalone generations have no product; querying with an empty id
    // would produce a redirect that loses the session cookie.
    enabled: Boolean(brand && data?.product_id),
  })

  useEffect(() => {
    if (data?.status === "completed")
      void queryClient.invalidateQueries({ queryKey: ["credits", brand?.id] })
  }, [data?.status, brand?.id, queryClient])
  const [selected, setSelected] = useState("")
  const asset = data?.assets.find((a) => a.id === selected) ?? data?.assets[0]
  const { data: prices } = useStudioPrices(brand?.id)
  const localFinal =
    prices?.kie_ready !== undefined && data?.parameters_json.strategy === "lock"
  const finalKey = useRef(crypto.randomUUID())
  const final = useMutation({
    mutationFn: async (resolution: "2K" | "4K") => {
      if (!brand || !asset || !prices) throw new Error(t("No image to refine"))
      return (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: {
            ...plan.link,
            resolution,
            concept_id: asset.id,
            quoted_units: localFinal ? 0 : prices[resolution],
            client_request_id: finalKey.current,
          },
        })
      ).data
    },
    onSuccess: (generation) => {
      finalKey.current = crypto.randomUUID()
      void queryClient.invalidateQueries({ queryKey: ["planner", brand?.id] })
      navigate({
        search: plan.search,
        to: "/studio/generations/$id",
        params: { id: generation.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })
  const drafts = useQuery({
    queryKey: ["drafts", brand?.id],
    queryFn: async () =>
      (await ContentService.readDrafts({ path: { brand_id: brand?.id ?? "" } }))
        .data,
    enabled: Boolean(brand && asset),
  })
  const existingDraft = drafts.data?.data
    .slice()
    .reverse()
    .find((draft) => draft.generated_asset_id === asset?.id)

  // Brand-aware export renders from the generation's own profile; standalone
  // generations (no profile) export without product text and brand styling.
  const options = useExportBranding(brand, data?.brand_profile_id)

  const exportImage = useMutation({
    mutationFn: (format: ContentExportFormat) => {
      if (!brand || !asset) throw new Error(t("Missing export source"))
      if (!options.ready) throw new Error("Brand unavailable")
      return downloadContentExport({
        brandId: brand.id,
        brandName: options.name,
        assetId: asset.id,
        productName: product?.name ?? undefined,
        format,
        branding: options.branding,
      })
    },
    onError: () => showErrorToast(t("Could not create the download.")),
  })

  const createDraft = useMutation({
    mutationFn: async (assetId: string) =>
      ContentService.createDraft({
        path: { brand_id: brand?.id ?? "" },
        body: { ...plan.link, generated_asset_id: assetId },
      }),
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: ["drafts", brand?.id] })
      void queryClient.invalidateQueries({ queryKey: ["planner", brand?.id] })
      navigate({
        search: plan.search,
        to: "/content/$id",
        params: { id: response.data.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })

  const retry = useMutation({
    mutationFn: async () =>
      GenerationsService.retryGeneration({
        path: { brand_id: brand?.id ?? "", request_id: id },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["generation", brand?.id, id],
      })
      showSuccessToast(t("Generation restarted"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const refine = useMutation({
    mutationFn: async () => {
      if (!brand || !asset) throw new Error(t("No image to refine"))
      return (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: {
            ...plan.link,
            product_id: data?.product_id ?? null,
            mode: "edit",
            quoted_units: prices?.["1K"],
            aspect_ratio: (data?.aspect_ratio ?? "4:5") as
              | "1:1"
              | "4:5"
              | "9:16"
              | "16:9",
            source_asset_id: asset.id,
            edit_instruction: refineInstruction.trim(),
            client_request_id: clientRequestIdRef.current,
          },
        })
      ).data
    },
    onSuccess: (generation) => {
      setRefineInstruction("")
      clientRequestIdRef.current = crypto.randomUUID()
      void queryClient.invalidateQueries({ queryKey: ["planner", brand?.id] })
      navigate({
        search: plan.search,
        to: "/studio/generations/$id",
        params: { id: generation.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />
  if (isLoading)
    return (
      <div className="space-y-6" aria-busy="true">
        <p role="status" className="sr-only">
          {t("Loading generation...")}
        </p>
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-14 w-full" />
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <Skeleton className="aspect-square w-full rounded-2xl" />
        </div>
      </div>
    )
  if (!data)
    return (
      <p className="text-sm text-muted-foreground">
        {t("Generation not found.")}
      </p>
    )

  if (["queued", "processing", "cancelled"].includes(data.status)) {
    const p = data.parameters_json
    const parent =
      typeof p.edit_from === "string"
        ? p.edit_from
        : typeof p.batch_id === "string"
          ? p.batch_id
          : null
    const stopped = data.status === "cancelled"
    const title = p.edit_from
      ? p.adjustments
        ? "در حال ذخیره نسخه جدید…"
        : "در حال ویرایش عکس…"
      : p.kind === "grid"
        ? "در حال آماده‌سازی ۹ پیشنهاد برای محصول شما…"
        : p.kind === "final"
          ? "در حال ساخت عکس نهایی…"
          : data.mode === "edit"
            ? "در حال ویرایش عکس…"
            : "در حال ساخت تصویر…"
    return (
      <section
        dir="rtl"
        className="mx-auto grid min-h-[60dvh] max-w-md content-center justify-items-center gap-4 py-6"
      >
        {stopped ? (
          <>
            <h1 className="text-xl font-semibold">تولید لغو شد</h1>
            <p>
              {Number(p.credits) > 0
                ? formatNumber(Number(p.credits)) +
                  " زر بابت بخش ارسال‌شده محاسبه شد."
                : "اعتباری کم نشد."}
            </p>
          </>
        ) : (
          <>
            <GeneratingNotice
              label={title}
              key={id}
              startedAt={
                typeof p.attempt_at === "string"
                  ? p.attempt_at
                  : data.created_at
              }
              progress={typeof p.progress === "number" ? p.progress : undefined}
              description={
                data.status === "queued"
                  ? "در صف تولید"
                  : p.stage === "finalizing"
                    ? "در حال آماده‌سازی نتیجه"
                    : p.stage === "submitting"
                      ? "در حال ارسال درخواست"
                      : p.stage === "generating"
                        ? "در حال پردازش تصویر"
                        : "در حال آماده‌سازی عکس مرجع"
              }
            />
            <p className="text-center text-sm leading-6 text-muted-foreground">
              می‌توانی از این صفحه خارج شوی. وقتی نتیجه آماده شد، همین‌جا در
              برنامه خبرت می‌کنیم.
            </p>
          </>
        )}
        {parent ? (
          <Button variant="ghost" asChild>
            <Link to="/studio/generations/$id" params={{ id: parent }}>
              {p.edit_from ? "بازگشت به نسخه قبلی" : "بازگشت به پیشنهادها"}
            </Link>
          </Button>
        ) : (
          <Button variant="ghost" asChild>
            <Link
              to="/studio"
              search={{
                product: data.product_id ?? undefined,
                source:
                  typeof p.source_image_id === "string"
                    ? p.source_image_id
                    : undefined,
              }}
            >
              بازگشت به استودیو
            </Link>
          </Button>
        )}
      </section>
    )
  }
  if (data.parameters_json.smart_action)
    return (
      <SmartResult
        key={id}
        data={data}
        signature={
          options.ready &&
          data.assets[0] && (
            <BrandSignature
              key={data.assets[0].id}
              assetId={data.assets[0].id}
              brandId={brand.id}
              name={options.name}
              branding={options.branding}
            />
          )
        }
        retry={() => retry.mutate()}
        retrying={retry.isPending}
      />
    )
  const sourceId =
    typeof data.parameters_json.source_image_id === "string"
      ? data.parameters_json.source_image_id
      : ""
  const productSource =
    product?.images.find((i) => i.id === sourceId) ??
    product?.images.find((image) => image.is_primary && !image.retired) ??
    product?.images[0]
  const sourceImageId = sourceId || productSource?.id || ""
  const retryCost = Number(
    data.parameters_json.retry_zar ?? data.parameters_json.credits ?? 1,
  )
  const blocked = (prices?.kie_ready ?? 1) <= 0
  const attached = Boolean(asset?.product_id)

  return (
    <StudioWorkspace
      key={id}
      previous={data}
      search={{
        product: data.product_id ?? undefined,
        source: sourceImageId || undefined,
      }}
    >
      <div className="min-w-0 space-y-4">
        <Card aria-busy={!asset && data.status !== "failed"}>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold capitalize">
                {t(data.mode)}
              </h2>
              <p className="text-sm text-muted-foreground">
                {product?.name ?? t("Standalone generation")} ·{" "}
                {data.aspect_ratio} ·{" "}
                {formatDate(data.created_at, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
            <Badge
              variant={
                data.status === "completed"
                  ? "default"
                  : data.status === "failed"
                    ? "destructive"
                    : "secondary"
              }
              className="capitalize"
            >
              {t(data.status)}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="h-[clamp(16rem,50dvh,36rem)] overflow-hidden rounded-xl bg-muted/50">
              {asset ? (
                <GeneratedImage brandId={brand.id} assetId={asset.id} />
              ) : (
                <div className="grid h-full place-items-center">
                  {t("No result")}
                </div>
              )}
            </div>
            {data.assets.length > 1 && (
              <fieldset
                aria-label="انتخاب تصویر"
                className="mt-3 flex flex-wrap justify-center gap-2"
              >
                {data.assets.map((a, i) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={a.id === asset?.id}
                    disabled={final.isPending}
                    onClick={() => setSelected(a.id)}
                    className="size-16 overflow-hidden rounded-xl border-2 border-transparent bg-muted p-0.5 aria-pressed:border-primary"
                  >
                    <GeneratedImage
                      brandId={brand.id}
                      assetId={a.id}
                      alt={t("Preview") + " " + formatNumber(i + 1)}
                    />
                  </button>
                ))}
              </fieldset>
            )}

            {asset && asset.integrity_status === "needs_review" && (
              <p
                role="status"
                className="mt-3 text-center text-sm leading-6 text-muted-foreground"
              >
                پیش از انتشار، جزئیات محصول را با عکس اصلی مقایسه کنید.
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 [&>button]:grow">
              {data.status === "failed" ? (
                data.parameters_json.retry_zar === null ? (
                  <p>
                    تعرفه تغییر کرده است. برای دیدن قیمت جدید، درخواست تازه‌ای
                    بسازید.
                  </p>
                ) : (
                  <LoadingButton
                    variant="outline"
                    onClick={() => retry.mutate()}
                    disabled={blocked && retryCost > 0}
                    loading={retry.isPending}
                  >
                    <RefreshCw className="me-2 h-4 w-4" /> {t("Retry")} · حداکثر{" "}
                    {formatNumber(retryCost)} زر
                  </LoadingButton>
                )
              ) : null}
              {asset && data.status === "completed" ? (
                <>
                  <Button
                    variant="default"
                    disabled={downloadingId === asset.id}
                    onClick={async () => {
                      if (!brand) return
                      setDownloadingId(asset.id)
                      try {
                        await downloadPrivateFile(
                          `/api/v1/brands/${brand.id}/generations/assets/${asset.id}/download`,
                          `zarnegar-${asset.id}.png`,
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
                        className="me-2 h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Download className="me-2 h-4 w-4" />
                    )}
                    {t("Download")}
                  </Button>
                </>
              ) : null}
              {asset && (
                <>
                  {" "}
                  {sourceImageId ? (
                    <Compare
                      ratio={(asset.width || 1) / (asset.height || 1)}
                      brandId={brand.id}
                      productId={data.product_id}
                      imageId={sourceImageId}
                      assetId={asset.id}
                    />
                  ) : null}
                  <Button
                    variant="outline"
                    onClick={() => {
                      const panel = document.getElementById("studio-settings")
                      panel?.focus()
                      panel?.scrollIntoView({ block: "start" })
                    }}
                  >
                    <RefreshCw />
                    {t("Generate again")}
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
        {asset && data.status === "completed" && (
          <div className="divide-y rounded-2xl border bg-card px-4">
            <details className="group">
              <summary className="cursor-pointer py-4 text-sm font-medium">
                خروجی پست و استوری
              </summary>
              <div className="flex flex-wrap items-center gap-3 pb-4 [&>label]:w-full">
                {options.selector}
                {asset && options.ready && (
                  <BrandSignature
                    key={asset.id}
                    assetId={asset.id}
                    brandId={brand.id}
                    name={options.name}
                    branding={options.branding}
                  />
                )}
                <Button
                  variant="outline"
                  onClick={() => exportImage.mutate("post")}
                  disabled={!options.ready || exportImage.isPending}
                >
                  {t("Export post")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => exportImage.mutate("story")}
                  disabled={!options.ready || exportImage.isPending}
                >
                  {t("Export story")}
                </Button>
              </div>
            </details>
            <details>
              <summary className="cursor-pointer py-4 text-sm font-medium">
                محصول و محتوای مرتبط
              </summary>
              <div className="flex flex-wrap gap-2 pb-4">
                {asset && data.status === "completed" && !attached ? (
                  <Button variant="ghost" onClick={() => setAttachOpen(true)}>
                    <ImagePlus className="me-2 h-4 w-4" />{" "}
                    {t("Attach to product")}
                  </Button>
                ) : null}
                {asset &&
                data.status === "completed" &&
                !attached &&
                sourceImageId ? (
                  <Button variant="ghost" asChild>
                    <Link
                      to="/products/new"
                      search={{
                        from_image: sourceImageId,
                        from_asset: asset.id,
                      }}
                    >
                      {t("Register as product")}
                    </Link>
                  </Button>
                ) : null}
                {asset && attached ? (
                  <Button variant="ghost" asChild>
                    <Link
                      to="/products/$id"
                      params={{ id: asset.product_id ?? "" }}
                    >
                      {t("View product")}
                    </Link>
                  </Button>
                ) : null}
                {asset && (
                  <AddPlan
                    source={{ asset_id: asset.id }}
                    title={t("Final image")}
                  />
                )}
                {existingDraft && !plan.id ? (
                  <Button asChild>
                    <Link to="/content/$id" params={{ id: existingDraft.id }}>
                      <FileText className="me-2 h-4 w-4" />{" "}
                      {t("Open content draft")}
                    </Link>
                  </Button>
                ) : asset && data.status === "completed" ? (
                  <LoadingButton
                    variant="outline"
                    onClick={() => createDraft.mutate(asset.id)}
                    loading={createDraft.isPending}
                  >
                    <FileText className="me-2 h-4 w-4" />{" "}
                    {t("Create content draft")}
                  </LoadingButton>
                ) : null}
              </div>
            </details>
          </div>
        )}

        {asset &&
          data.status === "completed" &&
          data.parameters_json.kind === "preview" &&
          prices &&
          asset.integrity_status !== "failed" && (
            <div className="rounded-2xl border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">
                تولید نسخهٔ نهایی با وضوح بیشتر
              </h3>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2">
                {(["2K", "4K"] as const)
                  .filter(
                    (r) =>
                      prices[r] &&
                      (r !== "2K" ||
                        data.aspect_ratio !== "4:5" ||
                        prices.portrait2),
                  )
                  .map((r) => (
                    <Button
                      key={r}
                      variant="outline"
                      className="h-auto min-h-12 flex-wrap whitespace-normal"
                      aria-label={[
                        t("Final image"),
                        r,
                        formatNumber(localFinal ? 0 : prices[r]),
                        "زر",
                      ].join(" ")}
                      disabled={(!localFinal && blocked) || final.isPending}
                      onClick={() => final.mutate(r)}
                    >
                      <bdi dir="ltr">{r}</bdi> ·{" "}
                      {formatNumber(localFinal ? 0 : prices[r])} زر
                    </Button>
                  ))}
              </div>{" "}
              {final.isPending && (
                <GeneratingNotice
                  variant="inline"
                  label="در حال آماده‌سازی خروجی نهایی"
                />
              )}
            </div>
          )}
        {data.error_message ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {data.error_message}
          </p>
        ) : null}

        {asset && (
          <details className="rounded-2xl border bg-card px-4">
            <summary className="cursor-pointer py-4 text-sm font-medium">
              {t("Refine this image")}
            </summary>
            <div className="w-full space-y-2 pb-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div className="grid min-w-0 flex-1 gap-2">
                  <Label className="sr-only" htmlFor="refine-instruction">
                    {t("Refine this image")}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "روشن‌تر",
                      "پس‌زمینه ساده‌تر",
                      "نمای نزدیک‌تر",
                      "سایه کمتر",
                    ].map((value) => (
                      <Button
                        key={value}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRefineInstruction(value)}
                      >
                        {value}
                      </Button>
                    ))}
                  </div>
                  <Input
                    id="refine-instruction"
                    value={refineInstruction}
                    placeholder={t("e.g. warmer light, darker backdrop")}
                    onChange={(event) =>
                      setRefineInstruction(event.target.value)
                    }
                  />
                </div>
                <LoadingButton
                  variant="outline"
                  aria-label={t("Refine")}
                  onClick={() => refine.mutate()}
                  loading={refine.isPending}
                  disabled={
                    blocked || !refineInstruction.trim() || !prices?.["1K"]
                  }
                >
                  {refine.isPending
                    ? t("Refining...")
                    : t("Refine") +
                      " · " +
                      formatNumber(prices?.["1K"] ?? 0) +
                      " زر"}
                </LoadingButton>
              </div>
              {refine.isPending ? (
                <GeneratingNotice
                  variant="inline"
                  label={t("Refining your image")}
                  description={t("This usually takes 1–2 minutes.")}
                />
              ) : null}
            </div>
          </details>
        )}
        {asset?.integrity_status === "failed" && (
          <p role="alert" className="text-destructive">
            {t(
              "Integrity failed: this output cannot be approved. Regenerate the image.",
            )}
          </p>
        )}
        <details className="rounded-2xl border px-4 py-4 text-sm text-muted-foreground">
          <summary className="cursor-pointer font-medium">
            {t("Request details")}
          </summary>
          <dl className="mt-3 grid gap-2 text-muted-foreground sm:grid-cols-2">
            <div>
              {t("Status")}: {t(data.status)}
            </div>
          </dl>
          {asset ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("Integrity")}</span>
                <Badge
                  variant={
                    asset.integrity_status === "failed"
                      ? "destructive"
                      : "outline"
                  }
                  className="capitalize"
                >
                  {t(asset.integrity_status)}
                </Badge>
              </div>
              {!asset.integrity_findings_json.verification_version &&
              typeof asset.integrity_findings_json.summary === "string" ? (
                <p className="text-muted-foreground">
                  {t(asset.integrity_findings_json.summary)}
                </p>
              ) : null}
              {Array.isArray(asset.integrity_findings_json.checks) ? (
                <ul className="list-disc ps-5 text-xs text-muted-foreground">
                  {(
                    asset.integrity_findings_json.checks as Array<
                      Record<string, unknown>
                    >
                  ).map((check, index) => (
                    <li key={index}>
                      {t(String(check.name))}: {t(String(check.result))}
                      {typeof check.note === "string" && (
                        <>
                          {" "}
                          —{" "}
                          {check.note.startsWith(
                            "Mean grayscale difference: ",
                          ) ? (
                            <>
                              {t("Mean grayscale difference")}{" "}
                              <bdi>
                                {digits === "persian"
                                  ? toPersianDigits(check.note.split(": ")[1])
                                  : check.note.split(": ")[1]}
                              </bdi>
                            </>
                          ) : (
                            t(check.note)
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </details>

        {asset && data.status === "completed" ? (
          <AttachToProductDialog
            open={attachOpen}
            onOpenChange={setAttachOpen}
            payload={{
              generatedAssetIds: [asset.id],
              originalImageIds: sourceImageId ? [sourceImageId] : [],
            }}
          />
        ) : null}
      </div>
    </StudioWorkspace>
  )
}
