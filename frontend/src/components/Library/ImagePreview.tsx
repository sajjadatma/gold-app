import { ZoomIn } from "lucide-react"
import type { ReactNode } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useI18n } from "@/i18n"

/** Mount the private full-size image only while the viewer is open. */
export function ImagePreview({
  children,
  caption,
}: {
  children: ReactNode
  caption: string
}) {
  const { t } = useI18n()
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={t("Image preview") + " · " + caption}
          className="group relative block size-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
        >
          {children}
          <span className="pointer-events-none absolute bottom-2 end-2 grid size-9 place-items-center rounded-full bg-black/60 text-white motion-safe:transition-transform motion-safe:group-hover:scale-110">
            <ZoomIn className="size-4" aria-hidden />
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("Image preview")}</DialogTitle>
          <DialogDescription>{caption}</DialogDescription>
        </DialogHeader>
        <div className="h-[min(65dvh,48rem)] overflow-hidden rounded-2xl bg-muted">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  )
}
