import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import {
  type ContentExportFormat,
  renderContentExport,
} from "@/lib/contentExport"

export function ExportPreview({
  brandId,
  assetId,
  brandName,
  productName,
  branding,
}: Omit<Parameters<typeof renderContentExport>[0], "format">) {
  const { t } = useI18n()
  const [format, setFormat] = useState<ContentExportFormat>()
  const [url, setUrl] = useState("")
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setUrl("")
    setFailed(false)
    if (!format) return
    let active = true
    let src = ""
    renderContentExport({
      brandId,
      assetId,
      brandName,
      productName,
      branding,
      format,
    })
      .then((blob) => {
        if (!active) return
        src = URL.createObjectURL(blob)
        setUrl(src)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (src) URL.revokeObjectURL(src)
    }
  }, [brandId, assetId, brandName, productName, branding, format])
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(["post", "story"] as const).map((f) => (
          <Button
            key={f}
            variant={format === f ? "secondary" : "outline"}
            aria-pressed={format === f}
            onClick={() => {
              setUrl("")
              setFailed(false)
              setFormat(format === f ? undefined : f)
            }}
          >
            {t(f === "post" ? "Preview post" : "Preview story")}
          </Button>
        ))}
      </div>
      {format &&
        (failed ? (
          <p role="alert">{t("Could not create the download.")}</p>
        ) : url ? (
          <img
            className="mx-auto max-h-[60vh] rounded-xl"
            src={url}
            alt={t(format === "post" ? "Preview post" : "Preview story")}
          />
        ) : (
          <p role="status">{t("Loading...")}</p>
        ))}
    </div>
  )
}
