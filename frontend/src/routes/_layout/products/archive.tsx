import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Archive, ArrowLeft } from "lucide-react"
import { useState } from "react"
import { ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { ProductCard } from "@/components/Products/ProductCard"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"

const PAGE_SIZE = 24

export const Route = createFileRoute("/_layout/products/archive")({
  component: ProductArchivePage,
  head: () => ({
    meta: [{ title: pageTitle("Archive - Products", "بایگانی - محصولات") }],
  }),
})

export function ProductArchivePage() {
  const { brand } = useBrand()
  const { t, formatNumber } = useI18n()
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["product-catalog", brand?.id, "archive", page],
    queryFn: async () =>
      (
        await ProductsService.readProductCatalog({
          path: { brand_id: brand?.id ?? "" },
          query: { status: "archived", page, page_size: PAGE_SIZE },
        })
      ).data,
    enabled: Boolean(brand),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE))
  const currentPage = data?.page ?? page

  return (
    <div className="mx-auto max-w-[100rem] space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ms-2 min-h-11">
        <Link to="/products">
          <ArrowLeft
            aria-hidden="true"
            className="me-2 h-4 w-4 rtl:rotate-180"
          />
          {t("Back to products")}
        </Link>
      </Button>
      <PageHeader
        icon={Archive}
        title={t("Product archive")}
        subtitle={t("You can restore archived products at any time.")}
      />
      {isLoading ? (
        <div className="grid gap-4 @lg:grid-cols-2 @[50rem]:grid-cols-3 @[68rem]:grid-cols-4">
          {Array.from({ length: 4 }).map((_item, index) => (
            <Skeleton key={index} className="h-80 rounded-[14px]" />
          ))}
        </div>
      ) : !data?.data.length ? (
        <EmptyState
          icon={Archive}
          title={t("The archive is empty")}
          hint={t("Products you archive will appear here.")}
          action={
            <Button asChild variant="secondary">
              <Link to="/products">{t("View products")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t("Archived products ({count})", {
              count: formatNumber(data.count),
            })}
          </p>
          <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @[50rem]:grid-cols-3 @[68rem]:grid-cols-4 @[1440px]:grid-cols-5 @[1760px]:grid-cols-6">
            {data.data.map((item) => (
              <ProductCard key={item.id} brandId={brand.id} item={item} />
            ))}
          </div>
          {totalPages > 1 && (
            <nav
              aria-label={t("Pagination")}
              className="flex items-center justify-center gap-3"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                {t("Previous")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {t("Page {page} of {total}", {
                  page: currentPage,
                  total: totalPages,
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                {t("Next")}
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
