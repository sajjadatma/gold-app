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
    <article className="flex h-full min-w-0 flex-col gap-4 rounded-[18px] border border-border bg-card p-4">
      <div className="flex min-w-0 items-start gap-4">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted sm:size-24">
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
            className="break-words font-heading font-semibold hover:underline"
          >
            {item.name}
          </Link>
          <p className="text-sm text-muted-foreground">
            {t(item.category)}
            {item.sku && (
              <>
                {" "}
                ·{" "}
                <span dir="ltr" className="inline-block whitespace-nowrap">
                  {item.sku}
                </span>
              </>
            )}
          </p>
          {remaining !== null && (
            <p className="text-sm text-muted-foreground">
              {formatNumber(remaining)} روز تا پایان مهلت بازیابی
            </p>
          )}
        </div>
      </div>
      <div className="mt-auto grid grid-cols-1 gap-2 sm:grid-cols-2">
        <LoadingButton
          onClick={onRestore}
          loading={restoring}
          disabled={pending}
          className="min-h-11"
        >
          <RotateCcw aria-hidden="true" className="size-4" /> بازیابی
        </LoadingButton>
        <Button
          variant="outline"
          onClick={onDelete}
          disabled={pending}
          className="min-h-11 text-destructive hover:text-destructive"
        >
          <Trash2 aria-hidden="true" className="size-4" /> حذف دائمی
        </Button>
      </div>
    </article>
  )
}
