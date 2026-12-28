import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useRef, useState } from "react"
import { useI18n } from "@/i18n"
import { uploadProductPhoto } from "@/lib/uploadProductPhoto"

export type PhotoQueueStatus =
  "pending" | "uploading" | "uploaded" | "duplicate" | "failed"

export type PhotoQueueItem = {
  key: string
  file: File
  status: PhotoQueueStatus
  progress: number
}

const PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

/**
 * Sequential product photo upload queue with per-file progress, retry and
 * duplicate classification. Files upload one at a time against the product
 * image endpoint; the caller decides when to flush (after product creation).
 */
export function usePhotoUploadQueue(brandId: string | undefined) {
  const queryClient = useQueryClient()
  const [items, setItems] = useState<PhotoQueueItem[]>([])
  const uploadingRef = useRef(false)
  const counterRef = useRef(0)

  const patchItem = useCallback(
    (key: string, patch: Partial<PhotoQueueItem>) => {
      setItems((current) =>
        current.map((item) =>
          item.key === key ? { ...item, ...patch } : item,
        ),
      )
    },
    [],
  )

  const addFiles = useCallback((files: FileList | File[]) => {
    const accepted: PhotoQueueItem[] = []
    for (const file of Array.from(files)) {
      if (!PHOTO_TYPES.has(file.type)) continue
      counterRef.current += 1
      accepted.push({
        key: `photo-${counterRef.current}`,
        file,
        status: "pending",
        progress: 0,
      })
    }
    if (accepted.length) {
      setItems((current) => [...current, ...accepted])
    }
    return accepted.length
  }, [])

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key))
  }, [])

  const uploadOne = useCallback(
    async (productId: string, item: PhotoQueueItem): Promise<boolean> => {
      patchItem(item.key, { status: "uploading", progress: 0 })
      const outcome = await uploadProductPhoto(
        brandId ?? "",
        productId,
        item.file,
        (fraction) => patchItem(item.key, { progress: fraction }),
      )
      if (outcome.ok) {
        patchItem(item.key, { status: "uploaded", progress: 1 })
        return true
      }
      patchItem(item.key, {
        status: outcome.duplicate ? "duplicate" : "failed",
        progress: 0,
      })
      return false
    },
    [brandId, patchItem],
  )

  /** Upload every pending/failed item sequentially against one product. */
  const uploadAll = useCallback(
    async (productId: string): Promise<{ ok: number; failed: number }> => {
      if (uploadingRef.current) return { ok: 0, failed: 0 }
      uploadingRef.current = true
      let ok = 0
      let failed = 0
      try {
        const pending = items.filter(
          (item) => item.status === "pending" || item.status === "failed",
        )
        for (const item of pending) {
          const success = await uploadOne(productId, item)
          if (success) ok += 1
          else failed += 1
        }
        if (ok > 0) {
          await queryClient.invalidateQueries({
            queryKey: ["product", brandId, productId],
          })
        }
      } finally {
        uploadingRef.current = false
      }
      return { ok, failed }
    },
    [brandId, items, queryClient, uploadOne],
  )

  const retryItem = useCallback(
    async (productId: string, key: string) => {
      const item = items.find((entry) => entry.key === key)
      if (!item) return false
      const success = await uploadOne(productId, item)
      if (success) {
        await queryClient.invalidateQueries({
          queryKey: ["product", brandId, productId],
        })
      }
      return success
    },
    [brandId, items, queryClient, uploadOne],
  )

  const reset = useCallback(() => setItems([]), [])

  const hasPending = items.some(
    (item) => item.status === "pending" || item.status === "failed",
  )
  const isUploading = items.some((item) => item.status === "uploading")

  return {
    items,
    addFiles,
    removeItem,
    retryItem,
    uploadAll,
    reset,
    hasPending,
    isUploading,
  }
}

/** Presentational queue list: thumbnails, progress, retry, remove. */
export function PhotoQueueList({
  items,
  onRetry,
  onRemove,
  previewUrls,
}: {
  items: PhotoQueueItem[]
  onRetry?: (key: string) => void
  onRemove?: (key: string) => void
  previewUrls: Record<string, string>
}) {
  const { t } = useI18n()
  const statusLabel: Record<PhotoQueueStatus, string> = {
    pending: t("Waiting"),
    uploading: t("Uploading"),
    uploaded: t("Uploaded"),
    duplicate: t("Duplicate photo"),
    failed: t("Failed"),
  }
  return (
    <ul className="grid gap-2" aria-live="polite">
      {items.map((item) => (
        <li
          key={item.key}
          className="anim flex items-center gap-3 rounded-xl border border-border bg-card p-2"
        >
          {previewUrls[item.key] ? (
            <img
              src={previewUrls[item.key]}
              alt={item.file.name}
              className="h-12 w-12 rounded-lg border border-border object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <bdi className="block max-w-full truncate text-sm">
              {item.file.name}
            </bdi>
            <p className="text-xs text-muted-foreground">
              {statusLabel[item.status]}
              {item.status === "uploading"
                ? ` · ${Math.round(item.progress * 100)}%`
                : null}
            </p>
          </div>
          {item.status === "duplicate" || item.status === "failed" ? (
            onRetry ? (
              <button
                type="button"
                className="min-h-11 rounded-lg px-3 text-sm text-primary underline"
                onClick={() => onRetry(item.key)}
              >
                {t("Retry")}
              </button>
            ) : null
          ) : null}
          {item.status !== "uploading" && onRemove ? (
            <button
              type="button"
              className="min-h-11 rounded-lg px-3 text-sm text-muted-foreground underline"
              onClick={() => onRemove(item.key)}
              aria-label={t("Remove {name}", { name: item.file.name })}
            >
              {t("Delete")}
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
