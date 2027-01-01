import { Link } from "@tanstack/react-router"
import { Camera, Gem } from "lucide-react"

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
  name,
}: {
  brandId: string
  productId: string
  imageId: string
  name: string
}) {
  return (
    <div className="relative aspect-square overflow-hidden bg-muted">
      <ProductImage
        brandId={brandId}
        productId={productId}
        imageId={imageId}
        alt={name}
        className="h-full w-full object-contain"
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
  const { t, formatNumber } = useI18n()
  const archived = item.status === "archived"
  const deleted = item.status === "deleted"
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
    item.readiness === "ready" && !archived && !deleted
      ? { to: "/studio", search: { product: item.id } }
      : {
          to: "/products/$id",
          params: { id: item.id },
          search: tab ? { tab } : undefined,
        }

  return (
    <article className="apple-card apple-card-hover anim relative flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] bg-card">
      <Link
        to="/products/$id"
        params={{ id: item.id }}
        aria-label={t("{name} details", { name: item.name })}
        className="relative block"
      >
        {item.primary_image ? (
          <ProductThumb
            brandId={brandId}
            productId={item.id}
            imageId={item.primary_image.id}
            name={item.name}
          />
        ) : (
          <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-linear-to-br from-secondary to-muted">
            <Gem
              className="size-14 rounded-full border border-primary/25 p-3.5 text-primary"
              aria-hidden="true"
            />
          </div>
        )}
      </Link>
      {!archived && !deleted && item.primary_image ? (
        <Button
          asChild
          size="icon"
          variant="secondary"
          className="absolute end-3 top-3 z-10 rounded-full bg-card text-foreground shadow-sm hover:bg-secondary"
          aria-label={t("Open in Studio")}
        >
          <Link to="/studio" search={{ product: item.id }}>
            <Camera className="h-4 w-4" />
            <span className="sr-only">{t("Open in Studio")}</span>
          </Link>
        </Button>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-4 pb-4 pt-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            to="/products/$id"
            params={{ id: item.id }}
            className="min-w-0 line-clamp-2 text-start font-heading text-base font-bold text-foreground wrap-anywhere hover:underline"
          >
            {item.name}
          </Link>
          <Badge variant="outline" className="capitalize">
            {t(item.category)}
          </Badge>
        </div>
        <p className="flex min-w-0 flex-wrap items-center gap-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {item.sku ? (
            <span dir="ltr" className="font-mono">
              {item.sku}
            </span>
          ) : null}
          {item.weight_grams ? (
            <>
              {item.sku ? " · " : null}
              <span className="whitespace-nowrap">
                {item.weight_grams} {t("g")}
              </span>
            </>
          ) : null}
          {item.price_amount && item.price_currency ? (
            <>
              {item.sku || item.weight_grams ? " · " : null}
              <span className="whitespace-nowrap">
                {formatNumber(Number(item.price_amount))} {item.price_currency}
              </span>
            </>
          ) : null}
        </p>
        <p className="text-xs text-muted-foreground">
          {t(
            item.image_count === 1
              ? "{count} source image"
              : "{count} source images",
            { count: formatNumber(item.image_count) },
          )}
          {" · "}
          {t(
            item.generated_count === 1
              ? "{count} generated image"
              : "{count} generated images",
            { count: formatNumber(item.generated_count) },
          )}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          {deleted ? (
            <Badge variant="secondary">{t("Trash")}</Badge>
          ) : archived ? (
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
            className="min-h-11 max-w-full whitespace-normal px-3"
            variant="secondary"
          >
            <Link {...actionTarget}>
              {deleted || archived ? t("View and restore") : config.action}
            </Link>
          </Button>
        </div>
      </div>
    </article>
  )
}

/** Compact row for the list view: scan-friendly catalog management. */
export function ProductListRow({
  brandId,
  item,
}: {
  brandId: string
  item: ProductCatalogItem
}) {
  const { t, formatDate, formatNumber } = useI18n()
  const image = item.primary_image
  return (
    <article className="apple-card apple-card-hover anim flex min-w-0 flex-wrap items-center gap-3 rounded-[22px] bg-card p-3 @xl:gap-4">
      <Link
        to="/products/$id"
        params={{ id: item.id }}
        className="size-16 shrink-0 overflow-hidden rounded-[14px] bg-secondary @xl:size-20"
        aria-label={t("{name} details", { name: item.name })}
      >
        {image ? (
          <ProductImage
            brandId={brandId}
            productId={item.id}
            imageId={image.id}
            alt={item.name}
            className="size-full object-contain"
          />
        ) : (
          <span className="grid size-full place-items-center">
            <Gem
              className="h-5 w-5 text-muted-foreground/60"
              aria-hidden="true"
            />
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link
            to="/products/$id"
            params={{ id: item.id }}
            className="min-w-0 line-clamp-2 text-start font-heading text-base font-bold text-foreground wrap-anywhere hover:underline"
          >
            {item.name}
          </Link>
          {item.status === "deleted" ? (
            <Badge variant="secondary">{t("Trash")}</Badge>
          ) : item.status === "archived" ? (
            <Badge variant="secondary">{t("Archived")}</Badge>
          ) : null}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {item.sku ? (
            <span dir="ltr" className="font-mono">
              {item.sku}
            </span>
          ) : null}
          {item.sku ? " · " : null}
          <span className="capitalize">{t(item.category)}</span>
          {item.weight_grams ? (
            <>
              {" · "}
              <span className="whitespace-nowrap">
                {item.weight_grams} {t("g")}
              </span>
            </>
          ) : null}
          {item.price_amount && item.price_currency ? (
            <>
              {" · "}
              <span className="whitespace-nowrap">
                {formatNumber(Number(item.price_amount))} {item.price_currency}
              </span>
            </>
          ) : null}
        </p>
      </div>
      <p className="hidden shrink-0 text-xs text-muted-foreground sm:block">
        {t(
          item.image_count === 1
            ? "{count} source image"
            : "{count} source images",
          { count: formatNumber(item.image_count) },
        )}
        {" · "}
        {t(
          item.generated_count === 1
            ? "{count} generated image"
            : "{count} generated images",
          { count: formatNumber(item.generated_count) },
        )}
      </p>
      <p className="hidden shrink-0 text-xs text-muted-foreground lg:block">
        {formatDate(item.updated_at, { dateStyle: "short" })}
      </p>
      <div className="ms-auto flex items-center gap-2">
        {item.status === "active" && (
          <Button
            asChild
            size="icon"
            variant="secondary"
            aria-label={t("Open in Studio")}
          >
            <Link to="/studio" search={{ product: item.id }}>
              <Camera className="h-4 w-4" />
              <span className="sr-only">{t("Open in Studio")}</span>
            </Link>
          </Button>
        )}
        <Button asChild size="sm" variant="outline">
          <Link to="/products/$id" params={{ id: item.id }}>
            {t("View")}
          </Link>
        </Button>
      </div>
    </article>
  )
}
