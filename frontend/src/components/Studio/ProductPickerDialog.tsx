import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Search } from "lucide-react"
import { useMemo, useState } from "react"

import { ProductsService } from "@/client"
import { ProductImage } from "@/components/Products/ProductImage"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"

/**
 * Lightweight product selection used by Studio, the attach flow and the
 * Library. Search and category filter run client-side over the active
 * catalog; "New product" hands off to the shared registration form.
 */
export function ProductPickerDialog({
  open,
  onOpenChange,
  onPick,
  triggerLabel,
  closeOnPick = true,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (productId: string, productName: string) => void
  triggerLabel?: string
  closeOnPick?: boolean
}) {
  const { brand } = useBrand()
  const { t, formatNumber } = useI18n()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string>("all")

  const { data, isLoading } = useQuery({
    queryKey: ["products", brand?.id],
    queryFn: async () =>
      (
        await ProductsService.readProducts({
          path: { brand_id: brand?.id ?? "" },
          query: {},
        })
      ).data,
    enabled: open && Boolean(brand),
  })

  const pieces = useMemo(() => {
    const active = (data?.data ?? []).filter(
      (product) => product.status === "active",
    )
    const needle = query.trim().toLowerCase()
    return active.filter((product) => {
      const matchesCategory =
        category === "all" || product.category === category
      const matchesQuery =
        !needle ||
        product.name.toLowerCase().includes(needle) ||
        (product.sku ?? "").toLowerCase().includes(needle)
      return matchesCategory && matchesQuery
    })
  }, [data, query, category])

  const categories = useMemo(
    () => Array.from(new Set((data?.data ?? []).map((p) => p.category))),
    [data],
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{triggerLabel ?? t("Select from products")}</DialogTitle>
          <DialogDescription>
            {t(
              "Product specifications and reference images load automatically.",
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground ltr:left-3 rtl:right-3"
              size={16}
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("Search by name or SKU")}
              aria-label={t("Search by name or SKU")}
              className="ps-9"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="min-w-[8rem]" aria-label={t("Category")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("All categories")}</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item} value={item} className="capitalize">
                  {t(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_item, index) => (
                <Skeleton key={index} className="h-28 rounded-xl" />
              ))}
            </div>
          ) : pieces.length === 0 ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">
                {t("No products match.")}
              </p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-3">
              {pieces.map((product) => {
                const image =
                  product.images.find((i) => i.is_primary && !i.retired) ??
                  product.images.find((i) => !i.retired) ??
                  product.images[0]
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      className="anim flex h-full w-full flex-col items-stretch gap-2 rounded-xl border border-border bg-card p-2 text-start transition-colors hover:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      onClick={() => {
                        onPick(product.id, product.name)
                        // Guard against a navigation race re-opening the
                        // controlled dialog before the parent state lands.
                        if (closeOnPick) onOpenChange(false)
                      }}
                    >
                      <span className="block aspect-square overflow-hidden rounded-lg bg-muted">
                        {image ? (
                          <ProductImage
                            brandId={brand?.id ?? ""}
                            productId={product.id}
                            imageId={image.id}
                            alt={product.name}
                            className="size-full object-contain"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <bdi className="block truncate text-sm font-semibold">
                          {product.name}
                        </bdi>
                        <span className="block truncate text-xs text-muted-foreground">
                          {product.sku ? (
                            <span dir="ltr" className="font-mono">
                              {product.sku}
                            </span>
                          ) : (
                            <span className="capitalize">
                              {t(product.category)}
                            </span>
                          )}
                          {" · "}
                          {formatNumber(product.images.length)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            {t("{count} active products", { count: pieces.length })}
          </p>
          <Button asChild variant="secondary" size="sm">
            <Link to="/products/new">{t("New product")}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
