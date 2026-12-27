import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Gem, Plus } from "lucide-react"
import { useEffect, useState } from "react"

import { ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"
import { fetchPrivateFile } from "@/lib/privateFiles"

export const Route = createFileRoute("/_layout/products/")({
  component: ProductsPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Products - Jewelry Brand Studio",
          "محصولات - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function ProductThumb({
  brandId,
  productId,
  imageId,
}: {
  brandId: string
  productId: string
  imageId: string
}) {
  const { t } = useI18n()
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let objectUrl: string | null = null
    fetchPrivateFile(
      `/api/v1/brands/${brandId}/products/${productId}/images/${imageId}/download`,
    )
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob)
        if (active) setUrl(objectUrl)
      })
      .catch(() => undefined)
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [brandId, productId, imageId])

  if (!url) return <Skeleton className="h-full w-full" />
  return (
    <img
      src={url}
      alt={t("Product source")}
      className="h-full w-full object-cover"
    />
  )
}

function ProductsPage() {
  const { brand } = useBrand()
  const { t, formatNumber } = useI18n()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["products", brand?.id],
    queryFn: async () =>
      (
        await ProductsService.readProducts({
          path: { brand_id: brand?.id ?? "" },
          query: {},
        })
      ).data,
    enabled: Boolean(brand),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  const count = data?.count ?? data?.data.length ?? 0
  const hasProducts = (data?.data.length ?? 0) > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Products")}
        subtitle={t("Jewelry pieces available for photography.")}
        actions={
          hasProducts ? (
            <Button asChild>
              <Link to="/products/new">
                <Plus className="mr-2 h-4 w-4" /> {t("New product")}
              </Link>
            </Button>
          ) : undefined
        }
      />

      {hasProducts ? (
        <p className="anim -mt-2 text-sm text-muted-foreground">
          {t(
            count === 1
              ? "{count} piece in the catalog"
              : "{count} pieces in the catalog",
            { count: formatNumber(count) },
          )}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-[14px]" />
          <Skeleton className="h-72 rounded-[14px]" />
          <Skeleton className="h-72 rounded-[14px]" />
        </div>
      ) : !data?.data.length ? (
        <EmptyState
          icon={Gem}
          title={t("No products yet")}
          hint={t(
            "No products yet. Add a jewelry piece and at least one source photo.",
          )}
          action={
            <Button asChild>
              <Link to="/products/new">
                <Plus className="mr-2 h-4 w-4" /> {t("Add your first product")}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.data.map((product) => {
            const primary =
              product.images.find((image) => image.is_primary) ??
              product.images[0]
            return (
              <Link
                key={product.id}
                to="/products/$id"
                params={{ id: product.id }}
                className="group block"
              >
                <article className="apple-card apple-card-hover anim flex h-full flex-col overflow-hidden rounded-[22px] bg-card">
                  <div className="relative mx-2.5 mt-2.5 aspect-square overflow-hidden rounded-[16px] bg-muted">
                    {primary ? (
                      <ProductThumb
                        brandId={brand.id}
                        productId={product.id}
                        imageId={primary.id}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Gem className="h-9 w-9 text-muted-foreground/60" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 px-4 pb-4 pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 truncate font-heading text-[16px] font-bold text-foreground">
                        {product.name}
                      </h2>
                      <Badge
                        variant={
                          product.images.length ? "secondary" : "outline"
                        }
                      >
                        {t(
                          product.images.length
                            ? "Ready for photography"
                            : "Missing photo",
                        )}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t(product.category)}
                      {product.sku ? (
                        <>
                          {" · "}
                          <span className="font-mono">{product.sku}</span>
                        </>
                      ) : null}
                      {" · "}
                      {t(
                        product.images.length === 1
                          ? "{count} source image"
                          : "{count} source images",
                        { count: formatNumber(product.images.length) },
                      )}
                    </p>
                  </div>
                </article>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ProductsPage
