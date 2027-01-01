import { Camera, ImagePlus, LibraryBig, Package } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { uploadBrandImage } from "@/lib/uploadProductPhoto"

/**
 * Quick Studio entry: drag-and-drop, device upload or camera capture.
 * Product and Library pickers stay secondary so a first-time user can
 * generate without ever registering a product.
 */
export function StudioDropzone({
  brandId,
  onUploaded,
  onPickProduct,
  onPickLibrary,
}: {
  brandId: string
  onUploaded: (imageId: string, views: string[]) => void
  onPickProduct: () => void
  onPickLibrary: () => void
}) {
  const { t } = useI18n()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const cameraInputRef = useRef<HTMLInputElement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)

  const percent =
    progress && progress > 0 && progress <= 1
      ? Math.round(progress * 100) || undefined
      : undefined
  const upload = async (files: File[]) => {
    setError(null)
    if (files.length > 5) {
      setError(t("Choose up to five photos per piece."))
      return
    }
    setProgress(0)
    const ids: string[] = []
    for (const [index, file] of files.entries()) {
      const outcome = await uploadBrandImage(brandId, file, (value) =>
        setProgress((index + value) / files.length),
      )
      if (!outcome.ok) {
        const message = outcome.duplicate
          ? t("This image already exists in your library")
          : t("Upload failed")
        if (!index) {
          setProgress(null)
          setError(message)
          return
        }
        showErrorToast(message)
        continue
      }
      if (!ids.includes(outcome.image.id)) ids.push(outcome.image.id)
    }
    setProgress(null)
    if (ids.length === files.length) showSuccessToast(t("Photo uploaded"))
    onUploaded(ids[0], ids.slice(1))
  }

  const handleFiles = (files: FileList | null) => {
    if (files?.length) void upload(Array.from(files))
  }

  return (
    <div className="apple-card @container/source grid min-w-0 grid-cols-1 grid-rows-[1fr_auto] gap-3 rounded-[22px] bg-card p-3 @[50rem]:min-h-[32rem]">
      <input
        ref={fileInputRef}
        multiple
        aria-label={t("Upload photo")}
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ""
        }}
      />
      <input
        ref={cameraInputRef}
        aria-label={t("Take photo")}
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ""
        }}
      />
      {error && (
        <p role="alert" className="row-start-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {progress === null ? (
        <button
          type="button"
          data-dragging={dragActive}
          className="group flex min-h-48 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[16px] border border-dashed border-input bg-background bg-radial-[at_50%_35%] from-primary/10 to-transparent to-70% px-4 py-8 transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[dragging=true]:border-primary data-[dragging=true]:bg-secondary"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragActive(false)
            handleFiles(event.dataTransfer.files)
          }}
        >
          <span
            aria-hidden
            className="pointer-events-none relative mb-4 flex w-44 max-w-full justify-center @[24rem]/source:w-56 [&_img]:aspect-[4/5] [&_img]:w-[48%] [&_img]:rounded-xl [&_img]:border-[3px] [&_img]:border-card [&_img]:object-cover [&_img]:shadow-lg motion-safe:[&_img]:transition-transform motion-safe:[&_img]:duration-300 motion-safe:[&_img]:ease-[var(--damped)]"
          >
            <img
              alt=""
              src="/assets/images/login-jewelry-dark.jpg"
              className="absolute top-2 left-0 -rotate-12 motion-safe:group-hover:-rotate-[17deg]"
            />
            <img
              alt=""
              src="/assets/images/zarnegar-hero.jpg"
              className="absolute top-2 right-0 rotate-12 motion-safe:group-hover:rotate-[17deg]"
            />
            <img
              alt=""
              src="/studio/campaign.webp"
              className="relative motion-safe:group-hover:-translate-y-2 motion-safe:group-data-[dragging=true]:-translate-y-2"
            />
          </span>
          <span className="pointer-events-none inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">
            <ImagePlus className="size-5" aria-hidden />
            {dragActive ? t("Drop the photo here") : t("Upload photo")}
          </span>
          <span className="pointer-events-none max-w-xs text-balance text-sm leading-relaxed text-muted-foreground">
            {t(
              "Choose up to five photos of one piece. The first is the main view.",
            )}
          </span>
        </button>
      ) : (
        <div className="m-auto grid w-full max-w-sm gap-2" aria-busy="true">
          <span className="text-sm font-medium">{t("Uploading photo...")}</span>
          <div
            role="progressbar"
            aria-label={t("Uploading photo...")}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            {percent ? (
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${percent}%` }}
              />
            ) : (
              <div dir="ltr" className="h-full">
                <div className="generating-bar h-full w-2/5 rounded-full bg-primary" />
              </div>
            )}
          </div>
          {percent && (
            <span className="text-xs text-muted-foreground">{percent}%</span>
          )}
        </div>
      )}
      <div className="grid min-w-0 grid-cols-3 items-stretch gap-2 [&_button]:border [&_button]:bg-background [&_button:hover]:bg-secondary [&_button]:h-auto [&_button]:min-w-0 [&_button]:flex-col [&_button]:gap-2 [&_button]:rounded-[14px] [&_button]:px-1 [&_button]:py-3 [&_button]:text-xs [&_button]:whitespace-normal @[26rem]/source:[&_button]:text-sm">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={progress !== null}
          onClick={() => cameraInputRef.current?.click()}
        >
          <Camera className="h-4 w-4" /> {t("Take photo")}
        </Button>
        <Button
          type="button"
          disabled={progress !== null}
          variant="ghost"
          size="sm"
          onClick={onPickLibrary}
        >
          <LibraryBig className="h-4 w-4" /> {t("Choose from library")}
        </Button>
        <Button
          type="button"
          disabled={progress !== null}
          variant="ghost"
          size="sm"
          onClick={onPickProduct}
        >
          <Package className="h-4 w-4" /> {t("Select from products")}
        </Button>
      </div>
    </div>
  )
}
