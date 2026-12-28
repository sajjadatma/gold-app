import { Link } from "@tanstack/react-router"
import { ExternalLink, Repeat, X } from "lucide-react"

import type { ProductPublic } from "@/client"
import { ProductImage } from "@/components/Products/ProductImage"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

/**
 * Compact summary of the product selected for a Studio draft: thumbnail,
 * name, SKU and the saved jewelry specifications that generation will use.
 */
export function SelectedProductCard({
  brandId,
  product,
  onChange,
  onClear,
}: {
  brandId: string
  product: ProductPublic
  onChange: () => void
  onClear: () => void
}) {
  const { t } = useI18n()
  const specs = [
    product.weight_grams ? `${product.weight_grams} ${t("g")}` : null,
    product.metal_purity ?? null,
    product.metal_color ? t(product.metal_color) : null,
    product.size ? `${t("Size")}: ${product.size}` : null,
  ].filter(Boolean)

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
      {(() => {
        const image =
          product.images.find((i) => i.is_primary && !i.retired) ??
          product.images.find((i) => !i.retired) ??
          product.images[0]
        return image ? (
          <span className="size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            <ProductImage
              brandId={brandId}
              productId={product.id}
              imageId={image.id}
              alt={product.name}
              className="size-full object-contain"
            />
          </span>
        ) : null
      })()}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{product.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {product.sku ? (
            <span dir="ltr" className="font-mono">
              {product.sku}
            </span>
          ) : (
            <span className="capitalize">{t(product.category)}</span>
          )}
          {specs.length > 0 ? ` · ${specs.join(" · ")}` : null}
          {" · "}
          {t(
            product.images.length === 1
              ? "{count} source image"
              : "{count} source images",
            { count: product.images.length },
          )}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onChange}
          aria-label={t("Change product")}
        >
          <Repeat className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only">{t("Change")}</span>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <Link
            to="/products/$id"
            params={{ id: product.id }}
            aria-label={t("View product")}
          >
            <ExternalLink className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">{t("View")}</span>
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          aria-label={t("Remove product selection")}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
