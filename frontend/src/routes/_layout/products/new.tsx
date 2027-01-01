import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  createFileRoute,
  useBlocker,
  useNavigate,
} from "@tanstack/react-router"
import { Camera, ImagePlus } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { z } from "zod"

import { LibraryService, type ProductCategory, ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import {
  emptyProductForm,
  ProductFormFields,
  type ProductFormValues,
} from "@/components/Products/ProductForm"
import { ProductImage } from "@/components/Products/ProductImage"
import {
  PhotoQueueList,
  usePhotoUploadQueue,
} from "@/components/Products/usePhotoUploadQueue"
import { PhotoGuide } from "@/components/Studio/PhotoGuide"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LoadingButton } from "@/components/ui/loading-button"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useProductDraft } from "@/hooks/useProductDraft"
import { pageTitle, useI18n } from "@/i18n"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/products/new")({
  validateSearch: z.object({
    from_views: z.array(z.string().uuid()).max(4).optional().catch(undefined),
    from_image: z.string().uuid().optional().catch(undefined),
    from_asset: z.string().uuid().optional().catch(undefined),
  }),
  component: NewProductPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "New product - Jewelry Brand Studio",
          "محصول جدید - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const DRAFT_FIELDS: (keyof ProductFormValues)[] = [
  "name",
  "category",
  "sku",
  "metal_type",
  "metal_purity",
  "metal_color",
  "stone_type",
  "size",
  "weight_grams",
  "manufacturing_fee_type",
  "manufacturing_fee_amount",
  "tax_type",
  "tax_amount",
  "price_amount",
  "price_currency",
  "description",
]

function NewProductPage() {
  const { brand } = useBrand()
  const { user } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const search = Route.useSearch()
  const fromImage = search.from_image
  const fromAsset = search.from_asset

  const [form, setForm] = useState<ProductFormValues>(emptyProductForm)
  const [nameError, setNameError] = useState<string | undefined>(undefined)
  const [dragActive, setDragActive] = useState(false)
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({})
  const failedUpload = useRef(false)
  const [savedProductId, setSavedProductId] = useState<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement | null>(null)
  // One request identity per registration attempt: a double-click or lost
  // response retries the same registration instead of creating duplicates.
  const creationRequestIdRef = useRef(crypto.randomUUID())
  const submittedRef = useRef(false)

  const queue = usePhotoUploadQueue(brand?.id)
  const draft = useProductDraft(user?.id, brand?.id, "new")

  // Recover an interrupted registration once on mount, before any edits.
  const recoveredRef = useRef(false)
  const { restoreDraft, lastCategory } = draft
  useEffect(() => {
    if (recoveredRef.current || !user || !brand) return
    recoveredRef.current = true
    const stored = restoreDraft()
    if (stored?.values.name) {
      setForm((current) => ({
        ...current,
        ...stored.values,
        category:
          (stored.values.category as ProductCategory) ?? current.category,
        price_currency: stored.values.price_currency || current.price_currency,
      }))
    } else {
      const remembered = lastCategory()
      if (remembered) {
        setForm((current) => ({
          ...current,
          category: remembered as ProductCategory,
        }))
      }
    }
  }, [user, brand, restoreDraft, lastCategory])

  // Debounced autosave of the visible text fields.
  useEffect(() => {
    if (!user || !brand || savedProductId) return
    const timer = window.setTimeout(() => {
      const snapshot: Record<string, string> = {}
      for (const field of DRAFT_FIELDS) {
        snapshot[field] = form[field]
      }
      draft.saveDraft(snapshot)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [form, user, brand, draft.saveDraft, savedProductId])

  // Local previews for queue thumbnails; revoked on unmount.
  useEffect(() => {
    const urls: Record<string, string> = {}
    for (const item of queue.items) {
      urls[item.key] = URL.createObjectURL(item.file)
    }
    setPreviewUrls(urls)
    return () => {
      for (const url of Object.values(urls)) URL.revokeObjectURL(url)
    }
  }, [queue.items])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!brand) throw new Error(t("No brand selected"))
      return (
        await ProductsService.createProduct({
          path: { brand_id: brand.id },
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
            price_amount: form.price_amount || null,
            price_currency:
              form.price_amount ||
              form.manufacturing_fee_amount ||
              form.tax_amount
                ? form.price_currency
                : null,
            creation_request_id: creationRequestIdRef.current,
          },
        })
      ).data
    },
    onSuccess: async (product) => {
      failedUpload.current = false
      if (queue.items.length > 0) {
        const outcome = await queue.uploadAll(product.id)
        if (outcome.failed > 0) {
          failedUpload.current = true
          setSavedProductId(product.id)
          showErrorToast(
            t(
              "{failed} photo(s) could not be uploaded. You can retry here or on the product page.",
              { failed: outcome.failed },
            ),
          )
        }
      }
      // Reuse the standalone library image and generated result the user
      // arrived with: association only, no re-upload, no regeneration.
      if (brand && (fromImage || fromAsset)) {
        try {
          await LibraryService.attachAssetsToProduct({
            path: { brand_id: brand.id, product_id: product.id },
            body: {
              original_image_ids: fromImage
                ? [fromImage, ...(search.from_views ?? [])]
                : [],
              generated_asset_ids: fromAsset ? [fromAsset] : [],
            },
          })
        } catch {
          showErrorToast(
            t(
              "The existing images could not be associated automatically. Attach them from the Library.",
            ),
          )
        }
      }
      draft.clearDraft()
      await queryClient.invalidateQueries({
        queryKey: ["product-catalog", brand?.id],
      })
      draft.rememberLastCategory(form.category)
      // A fresh identity for the next registration attempt.
      creationRequestIdRef.current = crypto.randomUUID()
      submittedRef.current = false
      return product
    },
    onError: (error) => {
      submittedRef.current = false
      handleError.bind(showErrorToast)(error)
    },
  })

  const leavingAfterSave = useRef(false)
  const dirty = savedProductId
    ? queue.hasPending
    : queue.items.length > 0 ||
      form.category !== (lastCategory() || emptyProductForm.category) ||
      Object.entries(form).some(
        ([key, value]) =>
          key !== "category" &&
          value !== emptyProductForm[key as keyof ProductFormValues],
      )
  useBlocker({
    enableBeforeUnload: () => dirty && !leavingAfterSave.current,
    shouldBlockFn: () =>
      !leavingAfterSave.current &&
      (mutation.isPending ||
        queue.isUploading ||
        (dirty && !window.confirm(t("Leave without saving changes?")))),
  })
  if (!brand) return <NoBrand />

  const saving = mutation.isPending || submittedRef.current

  const finish = async (
    mode: "catalog" | "detail" | "studio" | "another",
    productId: string,
  ) => {
    leavingAfterSave.current = mode !== "another"
    if (mode === "catalog") {
      showSuccessToast(t("Product saved"))
      await navigate({ to: "/products" })
      return
    }
    if (mode === "detail") {
      await navigate({ to: "/products/$id", params: { id: productId } })
      return
    }
    if (mode === "studio") {
      await navigate({ to: "/studio", search: { product: productId } })
      return
    }
    // Save and add another: reset the form, keep the last category.
    setForm((current) => ({
      ...emptyProductForm,
      category: current.category,
      manufacturing_fee_type: current.manufacturing_fee_type,
      tax_type: current.tax_type,
    }))
    setSavedProductId(null)
    queue.reset()
    showSuccessToast(t("Product saved"))
  }

  const submit = async (mode: "catalog" | "detail" | "studio" | "another") => {
    if (saving) return
    if (!form.name.trim()) {
      setNameError(t("Product name is required"))
      return
    }
    setNameError(undefined)
    submittedRef.current = true
    try {
      const product = await mutation.mutateAsync().catch(() => null)
      if (!product || failedUpload.current) return
      // Photos already uploaded on this attempt are queued state; failed
      // uploads do not block navigation (retry is available on the product).
      await finish(mode, product.id)
    } finally {
      submittedRef.current = false
    }
  }

  function closeRegistration() {
    if (saving) return
    void navigate({ to: "/products" })
  }

  if (savedProductId) {
    const viewProduct = () => {
      if (!queue.isUploading) void finish("detail", savedProductId)
    }
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) viewProduct()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle asChild>
              <h1>{t("Product saved")}</h1>
            </DialogTitle>
            <DialogDescription>{form.name}</DialogDescription>
          </DialogHeader>
          <PhotoQueueList
            items={queue.items}
            previewUrls={previewUrls}
            onRetry={
              queue.isUploading
                ? undefined
                : (key) => void queue.retryItem(savedProductId, key)
            }
          />
          <Button disabled={queue.isUploading} onClick={viewProduct}>
            {t("View product")}
          </Button>
        </DialogContent>
      </Dialog>
    )
  }

  const canSave = form.name.trim().length > 0 && !saving

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) closeRegistration()
      }}
    >
      <DialogContent className="top-auto bottom-0 left-1/2 max-h-[92dvh] w-full max-w-none translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-b-none rounded-t-[26px] p-0 sm:top-1/2 sm:bottom-auto sm:max-w-3xl sm:-translate-y-1/2 sm:rounded-[26px]">
        <DialogHeader className="gap-1 border-b bg-linear-to-r rtl:bg-linear-to-l from-secondary/70 to-card px-4 py-4 pe-16 text-start sm:ps-6">
          <DialogTitle asChild>
            <h1 className="text-2xl font-extrabold">{t("New product")}</h1>
          </DialogTitle>
          <DialogDescription>
            {t("Only name and category are required.")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-col overflow-hidden"
          onSubmit={(event) => {
            event.preventDefault()
            void submit("catalog")
          }}
        >
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto overscroll-contain p-4 sm:grid-cols-2 sm:p-6">
            <input
              ref={photoInputRef}
              className="hidden"
              aria-label={t("Add photos")}
              type="file"
              multiple
              accept="image/jpeg,image/webp,image/png"
              onChange={(event) => {
                if (event.target.files?.length) {
                  queue.addFiles(event.target.files)
                }
                event.target.value = ""
              }}
            />
            <div className="col-span-full flex flex-wrap items-center gap-2 rounded-[18px] border border-dashed border-input bg-muted/40 p-2 sm:gap-4 sm:p-4">
              <button
                type="button"
                aria-describedby="product-photo-hint"
                className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-2 text-start hover:bg-muted data-[dragging=true]:bg-primary/15"
                data-dragging={dragActive}
                onClick={() => photoInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragActive(false)
                  if (event.dataTransfer.files?.length) {
                    queue.addFiles(event.dataTransfer.files)
                  }
                }}
              >
                <ImagePlus
                  className="size-10 shrink-0 rounded-xl bg-secondary p-2 text-primary"
                  aria-hidden="true"
                />
                <span className="grid gap-1">
                  <span className="text-sm font-semibold">
                    {dragActive ? t("Drop photos here") : t("Add photos")}
                  </span>
                </span>
              </button>
              <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-card px-3 text-sm font-medium hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
                <Camera className="size-4 shrink-0" aria-hidden="true" />
                {t("Take photo")}
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => {
                    if (event.target.files?.length) {
                      queue.addFiles(event.target.files)
                    }
                    event.target.value = ""
                  }}
                />
              </label>
            </div>
            <p
              id="product-photo-hint"
              className="col-span-full -mt-2 text-sm text-muted-foreground"
            >
              {t("You can also save without a photo and add one later.")}
            </p>
            <PhotoGuide
              category={form.category}
              count={
                queue.items.length +
                (fromImage ? 1 + (search.from_views?.length ?? 0) : 0)
              }
            />
            {(fromImage || fromAsset) && (
              <div className="grid gap-2 col-span-full">
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Saved from Studio: these existing images will be associated after saving. No re-upload and no new generation.",
                  )}
                </p>
                <div className="flex flex-wrap gap-3">
                  {fromImage ? (
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
                      <span className="size-14 overflow-hidden rounded-lg border border-border bg-muted">
                        <ProductImage
                          brandId={brand?.id ?? ""}
                          imageId={fromImage}
                          alt=""
                          className="size-full object-contain"
                        />
                      </span>
                      <Badge variant="secondary">{t("Source photo")}</Badge>
                    </div>
                  ) : null}
                  {fromImage &&
                    search.from_views?.map((id, index) => (
                      <div
                        key={id}
                        className="size-16 overflow-hidden rounded-lg border"
                      >
                        <ProductImage
                          brandId={brand?.id ?? ""}
                          imageId={id}
                          alt={"نمای کمکی " + (index + 1)}
                          className="size-full object-contain"
                        />
                      </div>
                    ))}
                  {fromAsset ? (
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
                      <span className="size-14 overflow-hidden rounded-lg border border-border bg-muted">
                        <GeneratedImage
                          brandId={brand?.id ?? ""}
                          assetId={fromAsset}
                        />
                      </span>
                      <Badge variant="secondary">{t("Generated image")}</Badge>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
            {queue.items.length > 0 ? (
              <div className="col-span-full">
                <PhotoQueueList
                  items={queue.items}
                  previewUrls={previewUrls}
                  onRemove={queue.removeItem}
                />
              </div>
            ) : null}
            <ProductFormFields
              values={form}
              onChange={(next) => setForm({ ...form, ...next })}
              nameError={nameError}
              autoFocusName
            />
          </div>
          <div className="shrink-0 border-t bg-popover px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
            {mutation.isError && (
              <p role="alert" className="mb-2 text-sm text-destructive">
                {t("Product was not saved. Check the fields and retry.")}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <LoadingButton
                className="col-span-full h-auto min-h-11 whitespace-normal px-2 sm:col-span-1"
                type="submit"
                loading={saving}
                disabled={!canSave}
              >
                {saving ? t("Creating...") : t("Save product")}
              </LoadingButton>
              <Button
                type="button"
                className="h-auto min-h-11 whitespace-normal px-2"
                variant="secondary"
                disabled={!canSave}
                onClick={() => void submit("studio")}
              >
                {t("Save and continue to Studio")}
              </Button>
              <Button
                type="button"
                className="h-auto min-h-11 whitespace-normal px-2"
                variant="ghost"
                disabled={!canSave}
                onClick={() => void submit("another")}
              >
                {t("Save and add another")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default NewProductPage
