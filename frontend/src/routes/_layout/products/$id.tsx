import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createFileRoute,
  Link,
  useBlocker,
  useNavigate,
} from "@tanstack/react-router"
import {
  Archive,
  ArrowLeft,
  Camera,
  ImagePlus,
  Loader2,
  ZoomIn,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import {
  BrandModelsService,
  GenerationsService,
  type ProductCategory,
  ProductsService,
} from "@/client"
import { AddPlan } from "@/components/Calendar/QuickPlan"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { QuickPricing } from "@/components/Pricing/QuickPricing"
import { ProductCreativeHistory } from "@/components/Products/ProductCreativeHistory"
import { ProductDetailTabsList } from "@/components/Products/ProductDetailTabsList"
import {
  emptyProductForm,
  ProductFormFields,
  type ProductFormValues,
} from "@/components/Products/ProductForm"
import { ProductImage } from "@/components/Products/ProductImage"
import { PageHeader } from "@/components/Shell/PageHeader"
import { PhotoGuide } from "@/components/Studio/PhotoGuide"
import { modeFor, sceneName } from "@/components/Studio/scenes"
import { useScenes } from "@/components/Studio/useScenes"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useStudioPrices } from "@/hooks/useStudioPrices"
import { pageTitle, useI18n } from "@/i18n"
import { uploadProductPhoto } from "@/lib/uploadProductPhoto"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/products/$id")({
  validateSearch: z.object({
    tab: z.enum(["overview", "photos", "content"]).optional().catch(undefined),
  }),
  component: ProductDetailPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Product - Jewelry Brand Studio",
          "محصول - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function ProductDetailPage() {
  const { id } = Route.useParams()
  const search = Route.useSearch()
  const { brand } = useBrand()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [zoomImageId, setZoomImageId] = useState<string | null>(null)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
  const [form, setForm] = useState<ProductFormValues>({
    ...emptyProductForm,
    integrity_notes: "",
  })
  const [nameError, setNameError] = useState<string | undefined>(undefined)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["product", brand?.id, id],
    queryFn: async () =>
      (
        await ProductsService.readProduct({
          path: { brand_id: brand?.id ?? "", product_id: id },
        })
      ).data,
    enabled: Boolean(brand),
  })
  const productLoaded = data !== undefined

  // Populate form fields only when a different product is loaded. Refetches
  // triggered by image uploads or primary-image changes must never clobber
  // unsaved text edits.
  const lastPopulatedId = useRef<string | null>(null)
  const savedForm = useRef<string | null>(null)
  const submittedForm = useRef<string | null>(null)
  const leavingAfterAction = useRef(false)
  useEffect(() => {
    if (!productLoaded || !data || lastPopulatedId.current === data.id) return
    lastPopulatedId.current = data.id
    const initialForm: ProductFormValues = {
      name: data.name,
      category: data.category as ProductCategory,
      sku: data.sku ?? "",
      metal_type: data.metal_type ?? "",
      metal_purity: data.metal_purity ?? "",
      metal_color: data.metal_color ?? "",
      stone_type: data.stone_type ?? "",
      size: data.size ?? "",
      weight_grams: data.weight_grams ?? "",
      manufacturing_fee_type: data.manufacturing_fee_type ?? "percentage",
      manufacturing_fee_amount: data.manufacturing_fee_amount?.toString() ?? "",
      tax_type: data.tax_type ?? "percentage",
      tax_amount: data.tax_amount?.toString() ?? "",
      price_amount: data.price_amount ?? "",
      price_currency: data.price_currency ?? "IRT",
      description: data.description ?? "",
      integrity_notes: data.integrity_notes ?? "",
    }
    savedForm.current = JSON.stringify(initialForm)
    setForm(initialForm)
  }, [data, productLoaded])

  const dirty =
    savedForm.current !== null && savedForm.current !== JSON.stringify(form)
  useBlocker({
    enableBeforeUnload: () => dirty && !leavingAfterAction.current,
    shouldBlockFn: ({ current, next }) =>
      current.pathname !== next.pathname &&
      dirty &&
      !leavingAfterAction.current &&
      !window.confirm(t("Leave without saving changes?")),
  })

  const confirmDiscard = () =>
    !dirty || window.confirm(t("Leave without saving changes?"))

  const refresh = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["product", brand?.id, id],
    })
    await queryClient.invalidateQueries({ queryKey: ["products", brand?.id] })
    await queryClient.invalidateQueries({
      queryKey: ["product-catalog", brand?.id],
    })
  }

  const undoArchiveChange = async (expected: "active" | "archived") => {
    try {
      const path = { brand_id: brand?.id ?? "", product_id: id }
      const current = (await ProductsService.readProduct({ path })).data
      if (current.status !== expected) {
        showErrorToast("وضعیت محصول تغییر کرده است؛ امکان واگرد وجود ندارد.")
        return
      }
      if (expected === "archived")
        await ProductsService.restoreProduct({ path })
      else await ProductsService.archiveProduct({ path })
      await refresh()
      showSuccessToast("عملیات واگرد شد")
    } catch (error) {
      handleError.bind(showErrorToast)(
        error instanceof Error ? error : new Error(String(error)),
      )
    }
  }

  const save = useMutation({
    mutationFn: async () => {
      submittedForm.current = JSON.stringify(form)
      return ProductsService.updateProduct({
        path: { brand_id: brand?.id ?? "", product_id: id },
        body: {
          name: form.name.trim(),
          category: form.category,
          sku: form.sku.trim() || null,
          metal_type: form.metal_type || null,
          metal_purity: form.metal_purity || null,
          metal_color: form.metal_color || null,
          stone_type: form.stone_type || null,
          size: form.size || null,
          weight_grams: form.weight_grams || null,
          manufacturing_fee_type: form.manufacturing_fee_amount
            ? form.manufacturing_fee_type
            : null,
          manufacturing_fee_amount: form.manufacturing_fee_amount || null,
          tax_type: form.tax_amount ? form.tax_type : null,
          tax_amount: form.tax_amount || null,
          description: form.description || null,
          integrity_notes: form.integrity_notes || null,
          price_amount: form.price_amount || null,
          price_currency:
            form.price_amount ||
            form.manufacturing_fee_amount ||
            form.tax_amount
              ? form.price_currency
              : null,
        },
      })
    },
    onSuccess: async () => {
      savedForm.current = submittedForm.current
      await refresh()
      showSuccessToast(t("Product saved"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error(t("Choose an image first"))
      if (!brand) throw new Error(t("No brand selected"))
      const outcome = await uploadProductPhoto(brand.id, id, file, () => {})
      if (outcome.duplicate) {
        throw new Error(t("Duplicate photo"))
      }
      if (!outcome.ok) {
        throw new Error(outcome.error ?? t("Upload failed"))
      }
    },
    onSuccess: async () => {
      setFile(null)
      await refresh()
      showSuccessToast(t("Source image uploaded"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const setPrimary = useMutation({
    mutationFn: async (imageId: string) =>
      ProductsService.setPrimaryImage({
        path: { brand_id: brand?.id ?? "", product_id: id, image_id: imageId },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Primary image updated"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const retire = useMutation({
    mutationFn: async (imageId: string) =>
      ProductsService.retireProductImage({
        path: { brand_id: brand?.id ?? "", product_id: id, image_id: imageId },
      }),
    onSuccess: async () => {
      setConfirmRemoveId(null)
      await refresh()
      showSuccessToast(t("Photo removed"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const replace = useMutation({
    mutationFn: async ({ imageId, file }: { imageId: string; file: File }) => {
      if (!brand) throw new Error(t("No brand selected"))
      const response = await fetch(
        `/api/v1/brands/${brand.id}/products/${id}/images/${imageId}/replace`,
        { method: "POST", credentials: "include", body: toFormData(file) },
      )
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null)
        const detail =
          body && typeof body === "object" && "detail" in body
            ? String((body as Record<string, unknown>).detail)
            : t("Upload failed")
        throw new Error(detail)
      }
    },
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Photo replaced"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const archive = useMutation({
    mutationFn: async () =>
      ProductsService.archiveProduct({
        path: { brand_id: brand?.id ?? "", product_id: id },
      }),
    onSuccess: async () => {
      await refresh()
      toast.success(t("Product archived"), {
        action: {
          label: "واگرد",
          onClick: () => void undoArchiveChange("archived"),
        },
        cancel: {
          label: "مشاهده بایگانی",
          onClick: () => void navigate({ to: "/products/archive" }),
        },
      })
      await navigate({ to: "/products" })
    },
    onError: (error) => {
      leavingAfterAction.current = false
      handleError.bind(showErrorToast)(error)
    },
  })

  const restore = useMutation({
    mutationFn: async () =>
      ProductsService.restoreProduct({
        path: { brand_id: brand?.id ?? "", product_id: id },
      }),
    onSuccess: async () => {
      const fromTrash = data?.status === "deleted"
      await refresh()
      if (fromTrash) showSuccessToast("محصول بازیابی شد")
      else
        toast.success("محصول بازیابی شد", {
          action: {
            label: "واگرد",
            onClick: () => void undoArchiveChange("active"),
          },
        })
      await navigate({
        to: fromTrash ? "/products/trash" : "/products/archive",
      })
    },
    onError: (error) => {
      leavingAfterAction.current = false
      handleError.bind(showErrorToast)(error)
    },
  })

  const deleteProduct = useMutation({
    mutationFn: async () =>
      ProductsService.deleteProduct({
        path: { brand_id: brand?.id ?? "", product_id: id },
      }),
    onSuccess: async () => {
      setDeleteOpen(false)
      await refresh()
      toast.success("محصول به سطل زباله منتقل شد", {
        action: {
          label: "مشاهده سطل زباله",
          onClick: () => void navigate({ to: "/products/trash" }),
        },
      })
      await navigate({ to: "/products" })
    },
    onError: (error) => {
      leavingAfterAction.current = false
      handleError.bind(showErrorToast)(error)
    },
  })

  const { prefs } = useScenes(brand?.id)
  const usual = prefs.data?.default_scene
  const { data: prices } = useStudioPrices(brand?.id)
  const units = prices?.["1K"]
  const blocked = !units || (prices?.kie_ready ?? 1) <= 0
  const models = useQuery({
    queryKey: ["models", brand?.id],
    enabled: !!brand && usual === "model",
    queryFn: async () =>
      (
        await BrandModelsService.readModels({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
  })
  const quickModel =
    usual === "model"
      ? models.data?.data.find((m) => m.status === "ready")
      : undefined
  const activeImages = data?.images.filter((image) => !image.retired) ?? []
  const primaryImageId =
    activeImages.find((image) => image.is_primary)?.id ??
    activeImages[0]?.id ??
    null
  const quickId = useRef(crypto.randomUUID())
  const quick = useMutation({
    mutationFn: async () => {
      if (!brand || !usual || !units) throw new Error("Missing settings")
      return (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: {
            product_id: id,
            scene: usual,
            source_image_id: primaryImageId,
            brand_model_id: quickModel?.id,
            mode: modeFor(usual),
            aspect_ratio: "4:5",
            quoted_units: units,
            client_request_id: quickId.current,
          },
        })
      ).data
    },
    onSuccess: async (generation) => {
      quickId.current = crypto.randomUUID()
      await navigate({
        to: "/studio/generations/$id",
        params: { id: generation.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })
  const removeBackground = useMutation({
    mutationFn: async (imageId: string) => {
      if (!brand) throw new Error(t("No brand selected"))
      return (
        await GenerationsService.createGeneration({
          path: { brand_id: brand.id },
          body: {
            product_id: id,
            mode: "edit",
            aspect_ratio: "1:1",
            source_asset_id: imageId,
            quoted_units: units,
            client_request_id: crypto.randomUUID(),
            edit_instruction:
              "Remove the background completely and return the jewelry on a transparent background.",
          },
        })
      ).data
    },
    onSuccess: async (generation) => {
      await navigate({
        to: "/studio/generations/$id",
        params: { id: generation.id },
      })
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />
  if (isLoading)
    return <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
  if (isError) return <QueryError onRetry={() => refetch()} />
  if (!data)
    return (
      <p className="text-sm text-muted-foreground">{t("Product not found.")}</p>
    )

  if (data.status === "deleted") {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/products/trash">بازگشت به سطل زباله</Link>
        </Button>
        <PageHeader
          title={data.name}
          subtitle="این محصول تا ۳۰ روز پس از حذف قابل بازیابی است."
        />
        <Card>
          <CardContent className="flex flex-wrap items-start gap-5 pt-6">
            {data.images.find(
              (image) => image.is_primary && !image.retired,
            ) && (
              <div className="size-28 overflow-hidden rounded-xl border bg-muted">
                <ProductImage
                  brandId={brand.id}
                  productId={id}
                  imageId={
                    data.images.find(
                      (image) => image.is_primary && !image.retired,
                    )!.id
                  }
                  alt={data.name}
                />
              </div>
            )}
            <div className="space-y-2 text-sm">
              <p>
                {t("Category")}: {t(data.category)}
              </p>
              {data.sku && (
                <p>
                  شناسه محصول: <span dir="ltr">{data.sku}</span>
                </p>
              )}
              {data.description && (
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {data.description}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
        <LoadingButton
          onClick={() => {
            if (confirmDiscard()) {
              leavingAfterAction.current = true
              restore.mutate()
            }
          }}
          loading={restore.isPending}
        >
          بازیابی محصول
        </LoadingButton>
      </div>
    )
  }

  const activeTab = search.tab ?? "overview"
  const hasActiveImage = !!primaryImageId
  return (
    <div className="mx-auto max-w-[90rem] space-y-5">
      <Button variant="ghost" size="sm" asChild className="-ms-2 min-h-11">
        <Link
          to={data.status === "archived" ? "/products/archive" : "/products"}
        >
          <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" />{" "}
          {data.status === "archived" ? "بازگشت به بایگانی" : t("All products")}
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          className="apple-card min-w-0 w-full rounded-[22px] bg-card p-4 @xl:p-6"
          title={data.name}
          subtitle={
            <span className="mt-1 flex flex-wrap items-center gap-2">
              {data.sku && (
                <bdi dir="ltr" className="font-mono text-sm">
                  {data.sku}
                </bdi>
              )}
              <Badge variant="outline">{t(data.category)}</Badge>
              <Badge variant="secondary">{t(data.status)}</Badge>
            </span>
          }
          actions={
            <div className="grid max-w-full grid-cols-2 gap-2 @[38rem]:flex @[38rem]:flex-wrap">
              {data.status === "active" && <QuickPricing product={data} />}
              {data.status === "active" &&
                hasActiveImage &&
                usual &&
                (usual !== "model" || quickModel) &&
                !!units && (
                  <Button
                    className="col-span-2"
                    disabled={blocked || quick.isPending}
                    onClick={() => quick.mutate()}
                    variant="outline"
                  >
                    تولید پست با {sceneName(usual, data.category)}{" "}
                    {quickModel?.name} · {units.toLocaleString("fa-IR")} زر
                  </Button>
                )}
              {data.status === "active" &&
                (hasActiveImage ? (
                  <Button asChild className="col-span-2">
                    <Link to="/studio" search={{ product: id }}>
                      <Camera className="mr-2 h-4 w-4" />{" "}
                      {t("Generate photos in Studio")}
                    </Link>
                  </Button>
                ) : (
                  <Button asChild className="col-span-2" variant="secondary">
                    <Link
                      to="/products/$id"
                      params={{ id }}
                      search={{ tab: "photos" }}
                    >
                      <ImagePlus className="mr-2 h-4 w-4" /> {t("Add photo")}
                    </Link>
                  </Button>
                ))}
              {data.status === "active" && (
                <div className="col-span-2 [&_button]:w-full">
                  <AddPlan source={{ product_id: id }} title={data.name} />
                </div>
              )}
              {data.status === "archived" ? (
                <LoadingButton
                  variant="outline"
                  onClick={() => {
                    if (confirmDiscard()) {
                      leavingAfterAction.current = true
                      restore.mutate()
                    }
                  }}
                  loading={restore.isPending}
                >
                  {t("Restore")}
                </LoadingButton>
              ) : (
                <LoadingButton
                  variant="outline"
                  onClick={() => {
                    if (confirmDiscard()) {
                      leavingAfterAction.current = true
                      archive.mutate()
                    }
                  }}
                  loading={archive.isPending}
                >
                  <Archive className="mr-2 h-4 w-4" /> {t("Archive")}
                </LoadingButton>
              )}
              <Button
                variant="ghost"
                className="text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                حذف محصول
              </Button>
            </div>
          }
        />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          void navigate({
            to: "/products/$id",
            params: { id },
            search: { tab: value as "overview" | "photos" | "content" },
          })
        }}
      >
        <ProductDetailTabsList />

        <TabsContent
          value="overview"
          className="mt-3 grid min-w-0 items-start gap-5 @[56rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
        >
          <Link
            to="/products/$id"
            params={{ id }}
            search={{ tab: "photos" }}
            className="apple-card apple-card-hover grid min-w-0 overflow-hidden rounded-[22px] bg-card"
          >
            <div className="grid h-40 place-items-center bg-muted @sm:h-56 @[56rem]:aspect-square @[56rem]:h-auto">
              {primaryImageId ? (
                <ProductImage
                  brandId={brand.id}
                  productId={id}
                  imageId={primaryImageId}
                  alt={data.name}
                  className="size-full min-h-0 min-w-0 object-contain"
                />
              ) : (
                <ImagePlus aria-hidden className="size-10 text-primary" />
              )}
            </div>
            <span className="flex min-h-14 items-center justify-between gap-2 px-4 text-sm font-semibold text-primary">
              {t("Source photos")}
              <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" />
            </span>
          </Link>
          <Card>
            <CardHeader>
              <CardTitle>{t("Product details")}</CardTitle>
              <CardDescription>
                {t("Metadata used in generation and captions.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <ProductFormFields
                values={form}
                onChange={(next) => setForm({ ...form, ...next })}
                idPrefix="product"
                showIntegrityNotes
                nameError={nameError}
              />
              <div className="sm:col-span-2">
                <LoadingButton
                  onClick={() => {
                    if (!form.name.trim()) {
                      setNameError(t("Product name is required"))
                      return
                    }
                    setNameError(undefined)
                    save.mutate()
                  }}
                  loading={save.isPending}
                >
                  {save.isPending ? t("Saving...") : t("Save product")}
                </LoadingButton>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="photos">
          <Card
            data-source-panel
            className={
              data.images.length <= 1 ? "w-full max-w-xl" : "w-full max-w-4xl"
            }
          >
            <CardHeader>
              <CardTitle>{t("Source images")}</CardTitle>
              <CardDescription>
                {t("At least one photo is required before generation.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PhotoGuide
                category={data.category}
                count={activeImages.length}
              />
              <div className="grid gap-2">
                <Label htmlFor="source-image">{t("Add image")}</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-sm">
                    <ImagePlus className="mr-2 h-4 w-4" aria-hidden="true" />
                    {t("Choose files")}
                    <input
                      id="source-image"
                      className="sr-only"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => {
                        setFile(event.target.files?.[0] ?? null)
                        event.target.value = ""
                      }}
                    />
                  </label>
                  <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-sm">
                    <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
                    {t("Take photo")}
                    <input
                      className="sr-only"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(event) => {
                        setFile(event.target.files?.[0] ?? null)
                        event.target.value = ""
                      }}
                    />
                  </label>
                  <LoadingButton
                    onClick={() => upload.mutate()}
                    disabled={!file}
                    loading={upload.isPending}
                  >
                    {upload.isPending ? t("Uploading...") : t("Upload")}
                  </LoadingButton>
                  {file ? <bdi className="text-sm">{file.name}</bdi> : null}
                </div>
              </div>

              {data.images.length === 0 ? (
                <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                  {t("No source images yet.")}
                </p>
              ) : (
                <div
                  data-source-gallery
                  className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(14rem,18rem))]"
                >
                  {data.images.map((image) => (
                    <div
                      key={image.id}
                      className={
                        image.retired
                          ? "overflow-hidden rounded-lg border opacity-60"
                          : "overflow-hidden rounded-lg border"
                      }
                    >
                      <div className="relative aspect-[4/3] bg-muted">
                        <ProductImage
                          brandId={brand.id}
                          productId={data.id}
                          imageId={image.id}
                          alt={data.name}
                          className="h-full w-full object-contain"
                        />
                        <button
                          type="button"
                          className="absolute end-2 top-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-background/80 text-foreground"
                          onClick={() => setZoomImageId(image.id)}
                          aria-label={t("Zoom")}
                        >
                          <ZoomIn className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="space-y-2 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {image.retired ? (
                            <Badge variant="secondary">{t("Removed")}</Badge>
                          ) : null}
                          {!image.retired && image.is_primary ? (
                            <Badge variant="outline">{t("Primary")}</Badge>
                          ) : null}
                        </div>
                        {!image.retired && (
                          <div className="flex flex-wrap items-center gap-1">
                            <LoadingButton
                              size="sm"
                              variant="ghost"
                              className="min-h-11"
                              onClick={() => removeBackground.mutate(image.id)}
                              disabled={blocked}
                              loading={removeBackground.isPending}
                            >
                              {removeBackground.isPending
                                ? t("Removing background...")
                                : t("Remove background") +
                                  (units
                                    ? " · " +
                                      units.toLocaleString("fa-IR") +
                                      " زر"
                                    : "")}
                            </LoadingButton>
                            {!image.retired && !image.is_primary ? (
                              <LoadingButton
                                size="sm"
                                variant="ghost"
                                className="min-h-11"
                                onClick={() => setPrimary.mutate(image.id)}
                                loading={
                                  setPrimary.isPending &&
                                  setPrimary.variables === image.id
                                }
                              >
                                {t("Set primary")}
                              </LoadingButton>
                            ) : null}
                          </div>
                        )}
                        {!image.retired ? (
                          <div>
                            <p className="text-xs text-muted-foreground">
                              با جایگزینی، عکس جدید در محصول نمایش داده می‌شود و
                              محتوای قبلی حفظ می‌شود.
                            </p>
                            <div className="flex flex-wrap gap-1">
                              <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground underline">
                                {replace.isPending &&
                                replace.variables?.imageId === image.id ? (
                                  <>
                                    <Loader2
                                      className="h-4 w-4 animate-spin"
                                      aria-hidden="true"
                                    />
                                    {t("Uploading...")}
                                  </>
                                ) : (
                                  t("Replace")
                                )}
                                <input
                                  className="sr-only"
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={(event) => {
                                    if (
                                      replace.isPending &&
                                      replace.variables?.imageId === image.id
                                    ) {
                                      event.target.value = ""
                                      return
                                    }
                                    const next = event.target.files?.[0]
                                    if (next) {
                                      replace.mutate({
                                        imageId: image.id,
                                        file: next,
                                      })
                                    }
                                    event.target.value = ""
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                className="min-h-11 rounded-lg px-2 text-xs text-muted-foreground underline"
                                onClick={() => setConfirmRemoveId(image.id)}
                              >
                                {t("Remove")}
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content">
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {t(
                "Compare with the source photo: metal color, stone count and arrangement, shape, engravings, surface details and proportions.",
              )}
            </p>
            <ProductCreativeHistory
              productId={id}
              sourceImageId={primaryImageId}
            />
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>حذف محصول</DialogTitle>
            <DialogDescription>
              این محصول به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleteProduct.isPending}
            >
              انصراف
            </Button>
            <LoadingButton
              variant="destructive"
              loading={deleteProduct.isPending}
              onClick={() => {
                if (confirmDiscard()) {
                  leavingAfterAction.current = true
                  deleteProduct.mutate()
                }
              }}
            >
              انتقال به سطل زباله
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmRemoveId !== null}
        onOpenChange={(open) => {
          if (!open && !retire.isPending) setConfirmRemoveId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Remove this photo?")}</DialogTitle>
            <DialogDescription>
              {t(
                "Past content that used it stays intact; it just leaves the product's active photos.",
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={retire.isPending}
              onClick={() => setConfirmRemoveId(null)}
            >
              {t("Cancel")}
            </Button>
            <LoadingButton
              variant="destructive"
              loading={retire.isPending}
              onClick={() => confirmRemoveId && retire.mutate(confirmRemoveId)}
            >
              {t("Remove")}
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={zoomImageId !== null}
        onOpenChange={(open) => {
          if (!open) setZoomImageId(null)
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("Product source")}</DialogTitle>
          </DialogHeader>
          {zoomImageId ? (
            <div className="max-h-[70vh] overflow-auto">
              <ProductImage
                brandId={brand.id}
                productId={data.id}
                imageId={zoomImageId}
                className="h-auto w-full object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function toFormData(file: File): FormData {
  const formData = new FormData()
  formData.append("file", file)
  return formData
}

export default ProductDetailPage
