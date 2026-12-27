import { useQuery } from "@tanstack/react-query"
import { LibraryService } from "@/client"
import { ProductImage } from "@/components/Products/ProductImage"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"

/**
 * Picks a standalone original photo already in the brand library, so a
 * returning user can start a new Quick Studio draft without re-uploading.
 */
export function LibraryImagePickerDialog({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (imageId: string) => void
}) {
  const { brand } = useBrand()
  const { t, formatDate } = useI18n()

  const { data, isLoading } = useQuery({
    queryKey: ["library-standalone", brand?.id],
    queryFn: async () =>
      (
        await LibraryService.readAssets({
          path: { brand_id: brand?.id ?? "" },
          query: { kind: "original", association: "standalone", limit: 60 },
        })
      ).data,
    enabled: open && Boolean(brand),
  })

  const images = data?.data ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Choose from library")}</DialogTitle>
          <DialogDescription>
            {t("Standalone photos from earlier uploads and generations.")}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_item, index) => (
                <Skeleton key={index} className="aspect-square rounded-xl" />
              ))}
            </div>
          ) : images.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              {t("No standalone photos yet.")}
            </p>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="anim block w-full overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    onClick={() => {
                      onOpenChange(false)
                      onPick(item.id)
                    }}
                    title={formatDate(item.created_at, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  >
                    <span className="block aspect-square bg-muted">
                      <ProductImage
                        brandId={brand?.id ?? ""}
                        imageId={item.id}
                        alt=""
                        className="size-full object-contain"
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
