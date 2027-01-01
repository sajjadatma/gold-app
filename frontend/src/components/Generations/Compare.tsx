import { ScanSearch, X } from "lucide-react"
import { useState } from "react"
import { ProductImage } from "@/components/Products/ProductImage"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useI18n } from "@/i18n"
import { GeneratedImage } from "./GeneratedImage"
import { ProductReview } from "./ProductReview"

export function Compare({
  brandId,
  productId,
  imageId,
  assetId,
  additionalImageIds = [],
  review,
  ratio = 1,
}: {
  brandId: string
  productId?: string | null
  imageId: string
  ratio?: number
  assetId: string
  additionalImageIds?: string[]
  review?: {
    pending: boolean
    failed: boolean
    confirm: (close: () => void) => void
  }
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(0)
  const [sourceReady, setSourceReady] = useState(false)
  const [resultReady, setResultReady] = useState(false)
  const views = [imageId, ...additionalImageIds]
  const [split, setSplit] = useState(50)
  const [zoom, setZoom] = useState(1)
  const [center, setCenter] = useState("50% 50%")
  const style = { transform: `scale(${zoom})`, transformOrigin: center }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setView(0)
          setSourceReady(false)
          setResultReady(false)
          setSplit(50)
          setZoom(1)
        }
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button variant={review ? "default" : "outline"}>
          <ScanSearch />
          {t("Compare details")}
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="h-dvh max-w-full grid-rows-[auto_minmax(150px,1fr)_auto] gap-2 overflow-y-auto rounded-none p-3 sm:max-w-full"
      >
        <div className="flex items-center justify-between">
          <DialogTitle>{t("Compare details")}</DialogTitle>
          <DialogClose asChild>
            <Button
              aria-label={t("Close comparison")}
              variant="ghost"
              className="size-11"
            >
              <X />
            </Button>
          </DialogClose>
        </div>
        <div className="grid min-h-0 min-w-0 place-items-center [container-type:size]">
          <div
            style={{
              width: `min(100cqw, ${100 * ratio}cqh)`,
              aspectRatio: ratio,
            }}
            className="relative overflow-hidden rounded-lg bg-muted"
            dir="ltr"
          >
            <button
              type="button"
              className="absolute inset-0 size-full cursor-crosshair overflow-hidden"
              aria-label={t("Zoom level")}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                setCenter(
                  e.detail
                    ? ((e.clientX - rect.left) / rect.width) * 100 +
                        "% " +
                        ((e.clientY - rect.top) / rect.height) * 100 +
                        "%"
                    : "50% 50%",
                )
                if (zoom === 1) setZoom(2)
              }}
            >
              <span
                className="absolute inset-0"
                style={style}
                onLoadCapture={() => setResultReady(true)}
              >
                <GeneratedImage
                  brandId={brandId}
                  assetId={assetId}
                  alt={t("Generated result")}
                />
              </span>
              <span
                className="absolute inset-0 overflow-hidden bg-muted"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              >
                <span
                  className="absolute inset-0"
                  style={style}
                  onLoadCapture={() => setSourceReady(true)}
                >
                  <ProductImage
                    key={views[view]}
                    brandId={brandId}
                    productId={productId}
                    imageId={views[view]}
                    className="size-full object-contain"
                    alt={t("Source")}
                  />
                </span>
              </span>
            </button>
            <span
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
              style={{ left: `clamp(0px, calc(${split}% - 1px), 100% - 2px)` }}
            />
            <div className="pointer-events-none absolute inset-x-2 top-2 flex justify-between text-sm text-white [&>span]:rounded-lg [&>span]:bg-black/70 [&>span]:p-2">
              <span>{t("Source")}</span>
              <span>{t("Generated result")}</span>
            </div>
          </div>
        </div>
        <div className="mx-auto grid w-full min-w-0 max-w-3xl gap-1">
          {views.length > 1 && (
            <fieldset
              aria-label={t("Source")}
              className="flex justify-center gap-1"
            >
              {views.map((id, i) => (
                <Button
                  key={id}
                  variant={view === i ? "secondary" : "ghost"}
                  disabled={!!review && view === 0 && !sourceReady && i !== 0}
                  aria-pressed={view === i}
                  aria-label={i ? t("Reference view") + " " + i : t("Source")}
                  onClick={() => {
                    if (view === i) return
                    setSourceReady(false)
                    setZoom(1)
                    setSplit(50)
                    setView(i)
                  }}
                >
                  {i || t("Source")}
                </Button>
              ))}
            </fieldset>
          )}
          <div className="grid grid-cols-2 gap-x-5 text-sm [&_input]:min-w-0">
            <label>
              {t("Comparison divider")}
              <input
                className="block h-11 w-full accent-primary"
                dir="ltr"
                type="range"
                min="0"
                max="100"
                value={split}
                onChange={(e) => setSplit(+e.target.value)}
              />
            </label>
            <label>
              {t("Zoom level")} ×{zoom}
              <input
                className="block h-11 w-full accent-primary"
                dir="ltr"
                type="range"
                min="1"
                max="5"
                step=".25"
                value={zoom}
                onChange={(e) => setZoom(+e.target.value)}
              />
            </label>
          </div>
          {review && (
            <>
              {(!sourceReady || !resultReady) && (
                <p role="status" className="text-sm text-muted-foreground">
                  {t("Both images must load before you can confirm.")}
                </p>
              )}
              <ProductReview
                ready={sourceReady && resultReady}
                pending={review.pending}
                failed={review.failed}
                confirm={() => review.confirm(() => setOpen(false))}
              />
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
