import { fetchPrivateFile } from "@/lib/privateFiles"

export const contentExportFormats = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const

export type ContentExportFormat = keyof typeof contentExportFormats

export type ExportBranding = {
  kit?: import("@/client").BrandKit
  colors?: string[]
  logoAssetId?: string
  fontFamily?: string
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/u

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
  fontFamily: string,
) {
  const text = value.trim().replace(/\s+/gu, " ")
  if (!text) return

  const maxWidth = 912
  let size = maxSize
  context.font = `${weight} ${size}px "${fontFamily}"`
  while (size > 32 && context.measureText(text).width > maxWidth) {
    size -= 2
    context.font = `${weight} ${size}px "${fontFamily}"`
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

async function resolveFontFamily(family: string | undefined): Promise<string> {
  if (family) {
    try {
      const faces = await document.fonts.load(`700 64px "${family}"`)
      // Generic families (e.g. "serif") report check()=true but load no
      // faces; require real faces so the guard below stays consistent.
      if (faces.length && document.fonts.check(`700 64px "${family}"`)) {
        return family
      }
    } catch {
      // Fall through to the default typeface.
    }
  }
  return "Vazirmatn"
}

async function loadLogo(
  brandId: string,
  logoAssetId: string | undefined,
): Promise<ImageBitmap | HTMLImageElement | null> {
  if (!logoAssetId) return null
  const path = `/api/v1/brands/${brandId}/assets/${logoAssetId}/preview`
  try {
    return await createImageBitmap(await fetchPrivateFile(path))
  } catch {
    // SVG previews cannot be decoded as bitmaps; draw them via <img>.
    try {
      const blob = await fetchPrivateFile(path)
      const url = URL.createObjectURL(blob)
      const image = new Image()
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = reject
        image.src = url
      })
      URL.revokeObjectURL(url)
      return image
    } catch {
      return null
    }
  }
}

export async function renderContentExport({
  brandId,
  assetId,
  brandName,
  productName,
  format,
  branding,
  sourcePath,
}: {
  brandId: string
  assetId: string
  brandName: string
  // Optional: exports without product text center the brand line instead.
  productName?: string
  format: ContentExportFormat
  branding?: ExportBranding
  // Overrides the generated-asset source (e.g. exporting a library original).
  sourcePath?: string
}) {
  const kit = branding?.kit
  const fontFor = (text: string) =>
    /\p{Script=Arabic}/u.test(text) ? kit?.persian_font : kit?.english_font
  const [source, logo, fontFamily, productFont] = await Promise.all([
    fetchPrivateFile(
      sourcePath ??
        `/api/v1/brands/${brandId}/generations/assets/${assetId}/download`,
    ),
    loadLogo(brandId, branding?.logoAssetId),
    resolveFontFamily(fontFor(brandName) ?? branding?.fontFamily),
    resolveFontFamily(
      fontFor(productName ?? brandName) ?? branding?.fontFamily,
    ),
  ])
  const fonts = await Promise.all([
    document.fonts.load(`500 42px "${fontFamily}"`, brandName),
    document.fonts.load(`700 64px "${productFont}"`, productName ?? brandName),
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
  context.fillStyle = kit?.background ?? "#faf7ef"
  context.fillRect(0, 0, width, height)
  const brandColor = branding?.colors?.find((color) => HEX.test(color))
  if (brandColor && !kit) {
    context.globalAlpha = 0.08
    context.fillStyle = brandColor
    context.fillRect(0, 0, width, height)
    context.globalAlpha = 1
  }

  if (logo) {
    const maxHeight = format === "story" ? 140 : 56
    const scale = Math.min((width * 0.5) / logo.width, maxHeight / logo.height)
    const logoWidth = logo.width * scale
    const logoHeight = logo.height * scale
    context.drawImage(
      logo,
      (width - logoWidth) / 2,
      (photoTop - logoHeight) / 2 - (format === "story" ? 24 : 0),
      logoWidth,
      logoHeight,
    )
    logo instanceof ImageBitmap && logo.close?.()
  }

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
  const band = format === "story" ? 470 : 268
  const bandTop = photoTop + photoHeight
  if (kit?.secondary) {
    context.fillStyle = kit.secondary
    context.fillRect(width / 2 - 72, bandTop + 8, 144, 6)
  }
  if (productName?.trim()) {
    context.fillStyle = kit?.secondary ?? "#795524"
    drawLabel(context, brandName, bandTop + 64, 42, 500, fontFamily)
    context.fillStyle = kit?.primary ?? "#241a14"
    drawLabel(context, productName, bandTop + 142, 64, 700, productFont)
  } else {
    // Image-only export: keep the brand line, centered in the text band.
    context.fillStyle = kit?.primary ?? "#241a14"
    drawLabel(context, brandName, bandTop + band / 2, 64, 700, fontFamily)
  }

  return encodePNG(canvas)
}

function encodePNG(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error("PNG export failed"))
    }, "image/png")
  })
}
export async function downloadContentExport(
  options: Parameters<typeof renderContentExport>[0],
) {
  const { assetId, format } = options
  const png = await renderContentExport(options)
  savePNG(png, `zarnegar-${format}-${assetId}.png`)
}

function savePNG(png: Blob, filename: string) {
  const url = URL.createObjectURL(png)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export type SignatureSettings = {
  corner: "top-right" | "top-left" | "bottom-right" | "bottom-left"
  size: number
  opacity: number
  text: string
}

export async function downloadSignature(
  brandId: string,
  assetId: string,
  branding: ExportBranding,
  settings: SignatureSettings,
) {
  const { kit, logoAssetId } = branding
  const { corner, text, size, opacity } = settings
  const family = await resolveFontFamily(
    (/\p{Script=Arabic}/u.test(text) ? kit?.persian_font : kit?.english_font) ??
      branding.fontFamily,
  )
  if (text && !(await document.fonts.load(`700 48px "${family}"`, text)).length)
    throw new Error("Font unavailable")
  const source = await fetchPrivateFile(
    `/api/v1/brands/${brandId}/generations/assets/${assetId}/download`,
  )
  const photo = await createImageBitmap(source)
  let logo: Awaited<ReturnType<typeof loadLogo>> = null
  try {
    logo = await loadLogo(brandId, logoAssetId)
    if (logoAssetId && !logo) throw new Error("Logo unavailable")
    const canvas = document.createElement("canvas")
    canvas.width = photo.width
    canvas.height = photo.height
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Canvas unavailable")
    ctx.drawImage(photo, 0, 0)
    const edge = Math.min(photo.width, photo.height)
    const unit = (edge * size) / 100
    const pad = unit * 0.16
    const scale = logo
      ? Math.min(unit / logo.height, (2 * unit) / logo.width)
      : 0
    const lw = (logo?.width ?? 0) * scale
    const lh = (logo?.height ?? 0) * scale
    ctx.font = `700 ${unit * 0.48}px "${family}"`
    const tw = Math.min(ctx.measureText(text).width, unit * 3)
    const w = pad * 2 + lw + (logo && text ? pad : 0) + tw
    const h = pad * 2 + Math.max(lh, text ? unit * 0.8 : 0)
    const margin = edge * 0.03
    ctx.translate(
      corner.endsWith("right") ? photo.width - margin - w : margin,
      corner.startsWith("bottom") ? photo.height - margin - h : margin,
    )
    ctx.globalAlpha = opacity / 100
    ctx.fillStyle = kit?.background ?? "#ffffff"
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, pad)
    ctx.fill()
    if (logo) ctx.drawImage(logo, w - pad - lw, (h - lh) / 2, lw, lh)
    if (text) {
      ctx.fillStyle = kit?.primary ?? "#222222"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.direction = /\p{Script=Arabic}/u.test(text) ? "rtl" : "ltr"
      ctx.fillText(text, pad + tw / 2, h / 2, tw)
    }
    savePNG(await encodePNG(canvas), `zarnegar-branded-${assetId}.png`)
  } finally {
    photo.close()
    if (logo && "close" in logo) logo.close()
  }
}
