import { useMutation } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { type ProductCategory, ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { CreationSteps } from "@/components/Generations/CreationSteps"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

export const Route = createFileRoute("/_layout/products/new")({
  component: NewProductPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "New Product - Jewelry Brand Studio",
          "محصول جدید - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const categories: ProductCategory[] = [
  "ring",
  "necklace",
  "bracelet",
  "earrings",
  "set",
  "pendant",
  "other",
]

function NewProductPage() {
  const { brand } = useBrand()
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()
  const { t } = useI18n()
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState("")
  useEffect(() => {
    if (!file) {
      setPreview("")
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const [form, setForm] = useState({
    name: "",
    category: "ring" as ProductCategory,
    sku: "",
    metal_type: "",
    metal_color: "",
    stone_type: "",
    description: "",
    price_amount: "",
    price_currency: "IRT",
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (!brand) throw new Error(t("No brand selected"))
      return (
        await ProductsService.createProduct({
          path: { brand_id: brand.id },
          body: {
            name: form.name,
            category: form.category,
            sku: form.sku || null,
            metal_type: form.metal_type || null,
            metal_color: form.metal_color || null,
            stone_type: form.stone_type || null,
            description: form.description || null,
            price_amount: form.price_amount.trim() || null,
            price_currency: form.price_amount.trim()
              ? form.price_currency
              : null,
          },
        })
      ).data
    },
    onSuccess: async (product) => {
      if (file) {
        try {
          await ProductsService.uploadProductImage({
            path: { brand_id: product.brand_id, product_id: product.id },
            body: { file },
          })
          await navigate({ to: "/studio", search: { product: product.id } })
          return
        } catch {
          showErrorToast(t("Photo upload failed. Retry on this product."))
        }
      }
      navigate({ to: "/products/$id", params: { id: product.id } })
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />

  const text = (key: keyof typeof form, label: string, placeholder = "") => (
    <div className="grid gap-2">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        value={form[key] as string}
        placeholder={placeholder}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
      />
    </div>
  )

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title={t("New product")}
        subtitle={t("Photo optional, JPEG, PNG or WebP")}
      />

      <CreationSteps step={1} />
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (form.name.trim()) mutation.mutate()
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>{t("Product details")}</CardTitle>
            <CardDescription>
              {t("Only name and category are required.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted p-4 focus-within:ring-2 md:col-span-2">
              {preview && (
                <img
                  src={preview}
                  alt={t("Product")}
                  className="h-40 max-w-full object-contain"
                />
              )}
              <span className="font-semibold">
                {t("Upload a product photo")}
              </span>
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/webp,image/png"
                disabled={mutation.isPending}
                onChange={(e) => {
                  setFile(e.target.files?.[0])
                  e.target.value = ""
                }}
              />
              {file && <bdi className="max-w-full truncate">{file.name}</bdi>}
            </label>
            {file && (
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => setFile(undefined)}
              >
                {t("Delete")}
              </Button>
            )}
            <div className="grid gap-2">
              <Label htmlFor="product-name">{t("Name")}</Label>
              <Input
                id="product-name"
                maxLength={255}
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder={t("e.g. Solitaire Ring")}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-category">{t("Category")}</Label>
              <Select
                value={form.category}
                onValueChange={(value) =>
                  setForm({ ...form, category: value as ProductCategory })
                }
              >
                <SelectTrigger id="product-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem
                      key={category}
                      value={category}
                      className="capitalize"
                    >
                      {t(category)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <details className="min-w-0 md:col-span-2">
              <summary className="py-3 text-sm">
                {t("Advanced settings")}
              </summary>
              <div className="grid gap-4 md:grid-cols-2">
                {text("sku", t("SKU (optional)"))}
                {text("metal_type", t("Metal type"), t("e.g. 18k gold"))}
                {text("metal_color", t("Metal color"), t("e.g. yellow gold"))}
                {text("stone_type", t("Stone type"), t("e.g. diamond"))}
                <div className="grid gap-2">
                  <Label htmlFor="product-price">{t("Price")}</Label>
                  <Input
                    id="product-price"
                    inputMode="decimal"
                    placeholder="1250000"
                    value={form.price_amount}
                    onChange={(event) =>
                      setForm({ ...form, price_amount: event.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="product-currency">{t("Currency")}</Label>
                  <Select
                    value={form.price_currency}
                    onValueChange={(value) =>
                      setForm({ ...form, price_currency: value })
                    }
                  >
                    <SelectTrigger id="product-currency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["IRT", "USD", "EUR", "AED"].map((currency) => (
                        <SelectItem key={currency} value={currency}>
                          {t(currency)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2 md:col-span-2">
                  <Label htmlFor="product-description">
                    {t("Description")}
                  </Label>
                  <Textarea
                    id="product-description"
                    rows={3}
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                  />
                </div>
              </div>
            </details>
            <div className="md:col-span-2">
              <Button
                type="submit"
                disabled={!form.name.trim() || mutation.isPending}
              >
                {mutation.isPending ? t("Creating...") : t("Create product")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
