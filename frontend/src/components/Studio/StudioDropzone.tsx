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
      setError("برای هر محصول حداکثر ۵ عکس انتخاب کن.")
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
      ids.push(outcome.image.id)
    }
    setProgress(null)
    if (ids.length === files.length) showSuccessToast(t("Photo uploaded"))
    onUploaded(ids[0], ids.slice(1))
  }

  const handleFiles = (files: FileList | null) => {
    if (files?.length) void upload(Array.from(files))
  }

  return (
    <div className="grid min-w-0 grid-cols-1 place-items-center content-center gap-5 rounded-2xl border border-dashed border-primary/40 bg-gradient-to-b from-primary/5 to-card p-4 lg:min-h-[28rem]">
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
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {progress === null ? (
        <button
          type="button"
          className="flex min-h-52 hover:bg-primary/5 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
          <ImagePlus
            className="size-16 rounded-full bg-primary/10 p-4 text-primary"
            aria-hidden="true"
          />
          <span className="font-heading text-lg font-semibold">
            {dragActive ? t("Drop the photo here") : t("Upload photo")}
          </span>
          <span className="text-sm text-muted-foreground">
            از یک محصول ۱ تا ۵ عکس انتخاب کن. عکس اول، نمای اصلی است.
          </span>
        </button>
      ) : (
        <div className="grid w-full max-w-sm gap-2" aria-busy="true">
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
      <div className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={progress !== null}
          onClick={() => cameraInputRef.current?.click()}
        >
          <Camera className="h-4 w-4" /> {t("Take photo")}
        </Button>
        <Button
          type="button"
          disabled={progress !== null}
          variant="outline"
          size="sm"
          onClick={onPickLibrary}
        >
          <LibraryBig className="h-4 w-4" /> {t("Choose from library")}
        </Button>
        <Button
          type="button"
          disabled={progress !== null}
          variant="outline"
          size="sm"
          onClick={onPickProduct}
        >
          <Package className="h-4 w-4" /> {t("Select from products")}
        </Button>
      </div>
    </div>
  )
}
