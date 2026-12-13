import { fetchPrivateFile } from "@/lib/privateFiles"

export const contentExportFormats = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const

export type ContentExportFormat = keyof typeof contentExportFormats

export function isApprovedForDownload(draft: {
  approved_at?: string | null
  status: string
}) {
  return (
    Boolean(draft.approved_at) &&
    ["approved", "published", "publish_failed"].includes(draft.status)
  )
}

function drawLabel(
  context: CanvasRenderingContext2D,
  value: string,
  y: number,
  maxSize: number,
  weight: number,
) {
  const text = value.trim().replace(/\s+/gu, " ")
  if (!text) return

  const maxWidth = 912
  let size = maxSize
  context.font = `${weight} ${size}px Vazirmatn`
  while (size > 32 && context.measureText(text).width > maxWidth) {
    size -= 2
    context.font = `${weight} ${size}px Vazirmatn`
  }

  let label = text
  if (context.measureText(label).width > maxWidth) {
    const segments = text.match(/\P{Mark}\p{Mark}*|\p{Mark}+/gu) ?? []
    do {
      segments.pop()
      label = `${segments.join("")}…`
    } while (segments.length && context.measureText(label).width > maxWidth)
  }

  context.direction = /\p{Script=Arabic}/u.test(text) ? "rtl" : "ltr"
  context.fillText(label, 540, y)
}

export async function renderContentExport({
  brandId,
  assetId,
  brandName,
  productName,
  format,
}: {
  brandId: string
  assetId: string
  brandName: string
  productName: string
  format: ContentExportFormat
}) {
  const [source, fonts] = await Promise.all([
    fetchPrivateFile(
      `/api/v1/brands/${brandId}/generations/assets/${assetId}/download`,
    ),
    Promise.all([
      document.fonts.load("500 42px Vazirmatn", brandName),
      document.fonts.load("700 64px Vazirmatn", productName),
    ]),
  ])
  if (fonts.some((faces) => faces.length === 0)) {
    throw new Error("Export font unavailable")
  }

  const { width, height } = contentExportFormats[format]
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Canvas unavailable")

  const photoTop = format === "story" ? 248 : 80
  const photoHeight = height - photoTop - (format === "story" ? 470 : 268)
  context.fillStyle = "#faf7ef"
  context.fillRect(0, 0, width, height)

  const photo = await createImageBitmap(source)
  try {
    const scale = Math.min(920 / photo.width, photoHeight / photo.height)
    const photoWidth = photo.width * scale
    const scaledHeight = photo.height * scale
    context.drawImage(
      photo,
      (width - photoWidth) / 2,
      photoTop + (photoHeight - scaledHeight) / 2,
      photoWidth,
      scaledHeight,
    )
  } finally {
    photo.close()
  }

  context.textAlign = "center"
  context.textBaseline = "middle"
  context.fillStyle = "#795524"
  drawLabel(context, brandName, photoTop + photoHeight + 64, 42, 500)
  context.fillStyle = "#241a14"
  drawLabel(context, productName, photoTop + photoHeight + 142, 64, 700)

  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error("PNG export failed"))
    }, "image/png")
  })
  return png
}
export async function downloadContentExport(
  options: Parameters<typeof renderContentExport>[0],
) {
  const { assetId, format } = options
  const png = await renderContentExport(options)
  const url = URL.createObjectURL(png)
  const link = document.createElement("a")
  link.href = url
  link.download = `zarnegar-${format}-${assetId}.png`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
