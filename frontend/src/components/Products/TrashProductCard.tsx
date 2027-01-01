import { Link } from "@tanstack/react-router"
import { Gem, RotateCcw, Trash2 } from "lucide-react"
import type { ProductCatalogItem } from "@/client"
import { ProductImage } from "@/components/Products/ProductImage"
import { Button } from "@/components/ui/button"
import { LoadingButton } from "@/components/ui/loading-button"
import { useI18n } from "@/i18n"

export function TrashProductCard({
  item,
  brandId,
  onRestore,
  onDelete,
  pending,
  restoring,
}: {
  item: ProductCatalogItem
  brandId: string
  onRestore: () => void
  onDelete: () => void
  pending: boolean
  restoring: boolean
}) {
  const { t, formatNumber } = useI18n()
  const remaining = item.deleted_at
    ? Math.max(
        0,
        Math.ceil(
          (new Date(item.deleted_at).getTime() + 30 * 86400000 - Date.now()) /
            86400000,
        ),
      )
    : null
  return (
    <article className="apple-card @container/trash flex h-full min-w-0 flex-col gap-4 rounded-[22px] bg-card p-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted @[23rem]/trash:size-24">
          {item.primary_image ? (
            <ProductImage
              brandId={brandId}
              productId={item.id}
              imageId={item.primary_image.id}
              alt={item.name}
            />
          ) : (
            <Gem aria-hidden="true" className="size-7 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 space-y-1">
          <Link
            to="/products/$id"
            params={{ id: item.id }}
            className="wrap-anywhere font-heading font-semibold hover:underline"
          >
            {item.name}
          </Link>
          <p className="text-sm text-muted-foreground">
            {t(item.category)}
            {item.sku && (
              <>
                {" "}
                ·{" "}
                <span dir="ltr" className="wrap-anywhere">
                  {item.sku}
                </span>
              </>
            )}
          </p>
          {remaining !== null && (
            <p className="mt-2 w-fit rounded-xl bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground">
              {t("Days left to restore: {count}", {
                count: formatNumber(remaining),
              })}
            </p>
          )}
        </div>
      </div>
      <div className="mt-auto grid grid-cols-1 gap-2 border-t pt-3 @[19rem]/trash:grid-cols-[1fr_1.5fr] [&_button]:h-auto [&_button]:whitespace-normal [&_button]:px-3">
        <LoadingButton
          onClick={onRestore}
          loading={restoring}
          disabled={pending}
          className="min-h-11"
        >
          <RotateCcw aria-hidden="true" className="size-4" /> {t("Restore")}
        </LoadingButton>
        <Button
          variant="outline"
          onClick={onDelete}
          disabled={pending}
          className="min-h-11 border-destructive/30 text-destructive hover:text-destructive"
        >
          <Trash2 aria-hidden="true" className="size-4" />{" "}
          {t("Delete permanently")}
        </Button>
      </div>
    </article>
  )
}
