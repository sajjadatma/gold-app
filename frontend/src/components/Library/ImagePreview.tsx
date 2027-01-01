import { Maximize, ZoomIn, ZoomOut } from "lucide-react"
import { type ReactNode, useLayoutEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useI18n } from "@/i18n"

export function ImagePreview({
  children,
  caption,
  iconOnly = false,
  square = false,
}: {
  children: ReactNode
  caption: string
  iconOnly?: boolean
  square?: boolean
}) {
  const { t, formatNumber } = useI18n()
  const [zoom, setZoom] = useState(1)
  const viewport = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = viewport.current
    if (el && zoom > 1) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2
    }
  }, [zoom])
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setZoom(1)
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={t("Image preview") + " · " + caption}
          className={
            iconOnly
              ? "absolute top-0 left-0 grid w-[min(44px,45%)] aspect-square cursor-zoom-in place-items-center rounded-xl"
              : "relative block size-full cursor-zoom-in focus-visible:-outline-offset-4"
          }
        >
          {!iconOnly && children}
          <span
            className={
              "pointer-events-none grid place-items-center rounded-full bg-black/60 text-white " +
              (iconOnly ? "size-7" : "absolute top-2 left-2 size-9")
            }
          >
            <ZoomIn className="size-4" aria-hidden />
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="h-[94dvh] max-h-none max-w-[96vw] grid-rows-[auto_minmax(0,1fr)_auto] grid-cols-[minmax(0,1fr)] gap-2 p-3 sm:max-w-[94vw]">
        <DialogTitle className="flex min-h-12 items-center ps-2 pe-14 text-base">
          <span className="truncate">{caption}</span>
        </DialogTitle>
        <DialogDescription className="sr-only">
          {t("Image preview")}
        </DialogDescription>
        <div
          ref={viewport}
          dir="ltr"
          className="overflow-auto overscroll-contain rounded-2xl bg-black/90 [container-type:size] select-none data-[enlarged=true]:cursor-grab active:data-[enlarged=true]:cursor-grabbing"
          data-enlarged={zoom > 1}
          onPointerDown={(e) => {
            if (zoom > 1 && e.pointerType === "mouse" && e.button === 0)
              e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (
              e.pointerType === "mouse" &&
              e.currentTarget.hasPointerCapture(e.pointerId)
            )
              e.currentTarget.scrollBy(-e.movementX, -e.movementY)
          }}
        >
          <div
            className="flex justify-center items-center pointer-events-none"
            style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
          >
            <div
              className="size-full [&_img]:size-full [&_img]:object-contain [&_img]:rounded-none"
              style={
                square
                  ? {
                      width: zoom * 100 + "cqmin",
                      height: zoom * 100 + "cqmin",
                    }
                  : undefined
              }
            >
              {children}
            </div>
          </div>
        </div>
        <div dir="ltr" className="flex items-center justify-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("Zoom out")}
            disabled={zoom === 1}
            onClick={() => setZoom(zoom - 0.5)}
          >
            <ZoomOut />
          </Button>
          <Button
            variant="secondary"
            className="min-w-28 tabular-nums"
            aria-label={t("Fit image")}
            onClick={() => setZoom(1)}
          >
            <Maximize />
            <span aria-live="polite">{formatNumber(zoom * 100)}%</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("Zoom in")}
            disabled={zoom === 4}
            onClick={() => setZoom(zoom + 0.5)}
          >
            <ZoomIn />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
