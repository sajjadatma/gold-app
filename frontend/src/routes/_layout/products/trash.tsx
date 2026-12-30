import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowLeft, Trash2 } from "lucide-react"
import { useState } from "react"
import { type ProductCatalogItem, ProductsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { TrashProductCard } from "@/components/Products/TrashProductCard"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LoadingButton } from "@/components/ui/loading-button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { handleError } from "@/utils"

const PAGE_SIZE = 24

export const Route = createFileRoute("/_layout/products/trash")({
  component: ProductTrashPage,
  head: () => ({
    meta: [{ title: pageTitle("Trash - Products", "سطل زباله - محصولات") }],
  }),
})

export function ProductTrashPage() {
  const { brand } = useBrand()
  const { t, formatNumber } = useI18n()
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ProductCatalogItem | null>(null)
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const refresh = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["product-catalog", brand?.id],
    })
    await queryClient.invalidateQueries({ queryKey: ["products", brand?.id] })
  }
  const restore = useMutation({
    mutationFn: (id: string) =>
      ProductsService.restoreProduct({
        path: { brand_id: brand?.id ?? "", product_id: id },
      }),
    onSuccess: async (_result, id) => {
      await queryClient.invalidateQueries({
        queryKey: ["product", brand?.id, id],
      })
      await refresh()
      showSuccessToast("محصول بازیابی شد")
    },
    onError: handleError.bind(showErrorToast),
  })
  const remove = useMutation({
    mutationFn: (id: string) =>
      ProductsService.permanentlyDeleteProduct({
        path: { brand_id: brand?.id ?? "", product_id: id },
      }),
    onSuccess: async (_result, id) => {
      setSelected(null)
      queryClient.removeQueries({ queryKey: ["product", brand?.id, id] })
      await Promise.all(
        [
          "drafts",
          "draft",
          "library",
          "planner",
          "product-history",
          "product-attached-assets",
        ].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key, brand?.id] }),
        ),
      )
      await refresh()
      showSuccessToast("محصول برای همیشه حذف شد")
    },
    onError: handleError.bind(showErrorToast),
  })
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["product-catalog", brand?.id, "trash", page],
    queryFn: async () =>
      (
        await ProductsService.readProductCatalog({
          path: { brand_id: brand?.id ?? "" },
          query: { status: "deleted", page, page_size: PAGE_SIZE },
        })
      ).data,
    enabled: Boolean(brand),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE))
  const currentPage = data?.page ?? page

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ms-2 min-h-11">
        <Link to="/products">
          <ArrowLeft
            aria-hidden="true"
            className="me-2 h-4 w-4 rtl:rotate-180"
          />
          بازگشت به محصولات
        </Link>
      </Button>
      <PageHeader
        title="سطل زباله"
        subtitle="محصولات حذف‌شده تا ۳۰ روز پس از حذف قابل بازیابی هستند."
      />
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_item, index) => (
            <Skeleton key={index} className="h-80 rounded-[14px]" />
          ))}
        </div>
      ) : !data?.data.length ? (
        <EmptyState
          icon={Trash2}
          title="سطل زباله خالی است"
          hint="محصولاتی که حذف می‌کنید اینجا نمایش داده می‌شوند."
          action={
            <Button asChild variant="secondary">
              <Link to="/products">مشاهده محصولات</Link>
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {formatNumber(data.count)} محصول در سطل زباله
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 @[1760px]:grid-cols-4">
            {data.data.map((item) => (
              <TrashProductCard
                key={item.id}
                brandId={brand.id}
                item={item}
                onRestore={() => restore.mutate(item.id)}
                onDelete={() => setSelected(item)}
                pending={restore.isPending || remove.isPending}
                restoring={restore.isPending && restore.variables === item.id}
              />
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
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setSelected(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>حذف دائمی «{selected?.name}»؟</DialogTitle>
            <DialogDescription>
              این محصول و پیش‌نویس‌های محتوا و سابقهٔ انتشار وابسته به آن برای
              همیشه حذف می‌شوند و قابل بازیابی نیستند. عکس‌ها و تصاویر تولیدشده در
              کتابخانه باقی می‌مانند.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={remove.isPending}
              onClick={() => setSelected(null)}
            >
              انصراف
            </Button>
            <LoadingButton
              variant="destructive"
              loading={remove.isPending}
              onClick={() => selected && remove.mutate(selected.id)}
            >
              حذف دائمی محصول
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
