import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { Gem, LayoutGrid, List, Plus } from "lucide-react"
import { z } from "zod"
import { ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { ProductCard, ProductListRow } from "@/components/Products/ProductCard"
import {
  CATALOG_CATEGORIES,
  type CatalogFilterValues,
  ProductFilters,
} from "@/components/Products/ProductFilters"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

export const PAGE_SIZE = 24

const searchSchema = z.object({
  q: z.string().max(120).optional().catch(undefined),
  category: z.enum(CATALOG_CATEGORIES).optional().catch(undefined),
  status: z.enum(["active", "archived", "all"]).optional().catch(undefined),
  readiness: z
    .enum([
      "missing_image",
      "ready",
      "processing",
      "review_required",
      "approved",
    ])
    .optional()
    .catch(undefined),
  sort: z
    .enum([
      "newest",
      "oldest",
      "name_asc",
      "name_desc",
      "price_asc",
      "price_desc",
    ])
    .optional()
    .catch(undefined),
  page: z.coerce.number().int().min(1).max(999).optional().catch(undefined),
  view: z.enum(["grid", "list"]).optional().catch(undefined),
})

export const Route = createFileRoute("/_layout/products/")({
  validateSearch: searchSchema,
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

const SKELETON_COUNT = 6

function ProductsPage() {
  const { brand } = useBrand()
  const { t, formatNumber } = useI18n()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const view = search.view ?? "grid"

  const filters: CatalogFilterValues = {
    q: search.q ?? "",
    category: search.category,
    status: search.status ?? "active",
    readiness: search.readiness,
    sort: search.sort ?? "newest",
  }
  const page = search.page ?? 1

  const updateFilters = (
    next: Partial<CatalogFilterValues> & { page?: number },
  ) => {
    void navigate({
      to: "/products",
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        ...next,
        page: next.page ?? 1,
      }),
    })
  }

  const clearFilters = () => {
    void navigate({ to: "/products", search: {} })
  }

  const goToPage = (nextPage: number) => {
    void navigate({
      to: "/products",
      search: (prev: Record<string, unknown>) => ({ ...prev, page: nextPage }),
    })
  }

  const setView = (next: "grid" | "list") => {
    void navigate({
      to: "/products",
      search: (prev: Record<string, unknown>) => ({ ...prev, view: next }),
    })
  }

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["product-catalog", brand?.id, filters, page],
    queryFn: async () =>
      (
        await ProductsService.readProductCatalog({
          path: { brand_id: brand?.id ?? "" },
          query: {
            q: filters.q || undefined,
            category: filters.category,
            status: filters.status,
            readiness: filters.readiness,
            sort: filters.sort,
            page,
            page_size: PAGE_SIZE,
          },
        })
      ).data,
    enabled: Boolean(brand),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  const count = data?.count ?? 0
  const totalPages = data ? Math.max(1, Math.ceil(count / PAGE_SIZE)) : 1
  const hasFilters =
    Boolean(filters.q) ||
    Boolean(filters.category) ||
    Boolean(filters.readiness) ||
    filters.status !== "active"

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Products")}
        subtitle={t("Jewelry pieces available for photography.")}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
              <button
                type="button"
                className={cn(
                  "grid size-9 place-items-center rounded-md transition-colors",
                  view === "grid" && "bg-accent text-accent-foreground",
                )}
                aria-pressed={view === "grid"}
                aria-label={t("Grid view")}
                onClick={() => setView("grid")}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={cn(
                  "grid size-9 place-items-center rounded-md transition-colors",
                  view === "list" && "bg-accent text-accent-foreground",
                )}
                aria-pressed={view === "list"}
                aria-label={t("List view")}
                onClick={() => setView("list")}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <Button asChild>
              <Link to="/products/new">
                <Plus className="mr-2 h-4 w-4" /> {t("Add your first product")}
              </Link>
            </Button>
          </div>
        }
      />

      <ProductFilters
        values={filters}
        onChange={updateFilters}
        onClear={clearFilters}
        resultCount={data?.count}
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: SKELETON_COUNT }).map((_item, index) => (
            <Skeleton key={index} className="h-80 rounded-[14px]" />
          ))}
        </div>
      ) : !data || data.data.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Gem}
            title={t("No products match your filters")}
            hint={t("Try a different search or clear the filters.")}
            action={
              <Button variant="secondary" onClick={clearFilters}>
                {t("Clear filters")}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Gem}
            title={t("No products yet")}
            hint={t(
              "Register products to organize your catalog — or start right away in Studio with a single photo.",
            )}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button asChild variant="secondary">
                  <Link to="/products/new">
                    <Plus className="mr-2 h-4 w-4" /> {t("Add first product")}
                  </Link>
                </Button>
                <Button asChild>
                  <Link to="/studio">
                    <Gem className="mr-2 h-4 w-4" /> {t("Open the Studio")}
                  </Link>
                </Button>
              </div>
            }
          />
        )
      ) : (
        <>
          <p className="sr-only" aria-live="polite">
            {t(
              count === 1
                ? "{count} piece in the catalog"
                : "{count} pieces in the catalog",
              { count: formatNumber(count) },
            )}
          </p>
          {view === "list" ? (
            <div className="grid gap-3">
              {data.data.map((item) => (
                <ProductListRow key={item.id} brandId={brand.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.data.map((item) => (
                <ProductCard key={item.id} brandId={brand.id} item={item} />
              ))}
            </div>
          )}
          {totalPages > 1 ? (
            <nav
              aria-label="pagination"
              className="flex items-center justify-center gap-3"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
                aria-label={t("Previous")}
              >
                {t("Previous")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {t("Page {page} of {total}", {
                  page,
                  total: totalPages,
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
                aria-label={t("Next")}
              >
                {t("Next")}
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  )
}

export default ProductsPage
