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

export function Compare({
  brandId,
  productId,
  imageId,
  assetId,
}: {
  brandId: string
  productId?: string | null
  imageId: string
  assetId: string
}) {
  const { t } = useI18n()
  const [split, setSplit] = useState(50)
  const [zoom, setZoom] = useState(1)
  const [center, setCenter] = useState("50% 50%")
  const style = { transform: `scale(${zoom})`, transformOrigin: center }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <ScanSearch />
          {t("Compare details")}
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="h-dvh max-w-full grid-rows-[auto_minmax(0,1fr)_auto] rounded-none p-3 sm:max-w-full"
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
        <div
          className="relative min-h-0 overflow-hidden rounded-xl bg-muted"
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
            <span className="absolute inset-0" style={style}>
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
              <span className="absolute inset-0" style={style}>
                <ProductImage
                  brandId={brandId}
                  productId={productId}
                  imageId={imageId}
                  className="size-full object-contain"
                  alt={t("Source")}
                />
              </span>
            </span>
          </button>
          <span
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
            style={{ left: `${split}%` }}
          />
          <div className="pointer-events-none absolute inset-x-2 top-2 flex justify-between text-sm text-white [&>span]:rounded-lg [&>span]:bg-black/70 [&>span]:p-2">
            <span>{t("Source")}</span>
            <span>{t("Generated result")}</span>
          </div>
        </div>
        <div className="mx-auto grid w-full max-w-3xl gap-x-8 sm:grid-cols-2">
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
      </DialogContent>
    </Dialog>
  )
}
