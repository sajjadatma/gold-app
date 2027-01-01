import { useMutation } from "@tanstack/react-query"
import { ChevronDown, Download } from "lucide-react"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  downloadSignature,
  type ExportBranding,
  type SignatureSettings,
} from "@/lib/contentExport"

const corners = {
  "bottom-right": "پایین راست",
  "bottom-left": "پایین چپ",
  "top-right": "بالا راست",
  "top-left": "بالا چپ",
} as const

export function BrandSignature({
  branding,
  name,
  brandId,
  assetId,
}: {
  branding: ExportBranding
  name: string
  brandId: string
  assetId: string
}) {
  const id = useId()
  const [expanded, toggle] = useState(false)
  const [settings, set] = useState<SignatureSettings>({
    corner: "bottom-right",
    size: 7,
    opacity: 90,
    text: name,
  })
  const download = useMutation({
    mutationFn: () =>
      downloadSignature(brandId, assetId, branding, {
        ...settings,
        text: settings.text.trim(),
      }),
  })
  const { kit, logoAssetId } = branding
  if (!kit && !logoAssetId && !branding.fontFamily && !branding.colors?.length)
    return null
  return (
    <div className="grid min-w-0 gap-2 rounded-2xl border p-3" dir="rtl">
      <Button
        variant="ghost"
        aria-expanded={expanded}
        onClick={() => toggle(!expanded)}
        className="justify-between"
      >
        امضای بصری برند · تنظیمات
        <ChevronDown className={expanded ? "rotate-180" : ""} />
      </Button>
      {expanded && (
        <div className="grid gap-3 py-3 text-sm">
          <label htmlFor={id} className="grid gap-1">
            نوشته روی عکس
            <Input
              id={id}
              maxLength={60}
              dir="auto"
              style={{
                fontFamily: /\p{Script=Arabic}/u.test(settings.text)
                  ? kit?.persian_font
                  : kit?.english_font,
              }}
              value={settings.text}
              onChange={(e) => set({ ...settings, text: e.target.value })}
            />
          </label>
          <Select
            value={settings.corner}
            onValueChange={(corner) =>
              set({
                ...settings,
                corner: corner as SignatureSettings["corner"],
              })
            }
          >
            <SelectTrigger className="w-full" aria-label="جای امضا">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(corners).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(["size", "opacity"] as const).map((k) => (
            <label key={k} className="flex items-center justify-between gap-3">
              {k === "size" ? "اندازه" : "شفافیت"} {settings[k]}٪
              <input
                className="min-w-0 flex-1 accent-primary"
                dir="ltr"
                type="range"
                min={k === "size" ? 4 : 20}
                max={k === "size" ? 14 : 100}
                value={settings[k]}
                onChange={(e) =>
                  set({ ...settings, [k]: Number(e.target.value) })
                }
              />
            </label>
          ))}
        </div>
      )}
      <Button
        variant="secondary"
        disabled={download.isPending || (!logoAssetId && !settings.text.trim())}
        onClick={() => download.mutate()}
      >
        <Download />
        {download.isPending
          ? "در حال آماده‌سازی…"
          : logoAssetId
            ? "دانلود با لوگو و امضا"
            : "دانلود با امضای برند"}
      </Button>
      {download.isError && (
        <p role="alert" className="text-sm text-destructive">
          خروجی امضادار آماده نشد. دوباره تلاش کنید.
        </p>
      )}
    </div>
  )
}
