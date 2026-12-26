import { Link } from "@tanstack/react-router"
import { Gem } from "lucide-react"

import type { ProductCatalogItem } from "@/client"
import { ProductImage } from "@/components/Products/ProductImage"
import {
  type CatalogReadiness,
  ProductReadinessBadge,
  readinessConfig,
} from "@/components/Products/ProductReadiness"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

function ProductThumb({
  brandId,
  productId,
  imageId,
}: {
  brandId: string
  productId: string
  imageId: string
}) {
  return (
    <div className="relative mx-3 mt-3 aspect-square overflow-hidden rounded-[10px] border border-border bg-[radial-gradient(circle_at_50%_35%,#ffffff,#f3e9d8)] dark:border-border dark:bg-secondary">
      <ProductImage
        brandId={brandId}
        productId={productId}
        imageId={imageId}
        className="h-full w-full object-cover"
      />
    </div>
  )
}

export function ProductCard({
  brandId,
  item,
}: {
  brandId: string
  item: ProductCatalogItem
}) {
  const { t } = useI18n()
  const archived = item.status === "archived"
  const config = readinessConfig(item.readiness as CatalogReadiness, (key) =>
    t(key),
  )
  const tab =
    item.readiness === "missing_image"
      ? ("photos" as const)
      : item.readiness === "ready"
        ? undefined
        : ("content" as const)
  const actionTarget =
    item.readiness === "ready" && !archived
      ? { to: "/studio", search: { product: item.id } }
      : {
          to: "/products/$id",
          params: { id: item.id },
          search: tab ? { tab } : undefined,
        }

  return (
    <article className="anim flex h-full flex-col overflow-hidden rounded-[14px] border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(160,120,60,0.14)]">
      <Link
        to="/products/$id"
        params={{ id: item.id }}
        aria-label={t("{name} details", { name: item.name })}
        className="block"
      >
        {item.primary_image ? (
          <ProductThumb
            brandId={brandId}
            productId={item.id}
            imageId={item.primary_image.id}
          />
        ) : (
          <div className="relative mx-3 mt-3 flex aspect-square items-center justify-center overflow-hidden rounded-[10px] border border-border bg-[radial-gradient(circle_at_50%_35%,#ffffff,#f3e9d8)] dark:border-border dark:bg-secondary">
            <Gem
              className="h-9 w-9 text-muted-foreground/60"
              aria-hidden="true"
            />
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 px-4 pb-4 pt-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            to="/products/$id"
            params={{ id: item.id }}
            className="min-w-0 truncate font-heading text-[15px] font-semibold text-foreground hover:underline"
          >
            {item.name}
          </Link>
          <Badge variant="outline" className="capitalize">
            {t(item.category)}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {item.sku ? (
            <span dir="ltr" className="font-mono">
              {item.sku}
            </span>
          ) : null}
          {item.sku && item.image_count ? " · " : null}
          {t(
            item.image_count === 1
              ? "{count} source image"
              : "{count} source images",
            { count: item.image_count },
          )}
          {item.weight_grams ? (
            <>
              {" · "}
              <span className="whitespace-nowrap">
                {item.weight_grams} {t("g")}
              </span>
            </>
          ) : null}
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          {archived ? (
            <Badge variant="secondary">{t("Archived")}</Badge>
          ) : (
            <ProductReadinessBadge
              readiness={item.readiness as CatalogReadiness}
              t={(key) => t(key)}
            />
          )}
          <Button
            asChild
            size="sm"
            variant={config.variant === "default" ? "default" : "secondary"}
          >
            <Link {...actionTarget}>{config.action}</Link>
          </Button>
        </div>
      </div>
    </article>
  )
}
