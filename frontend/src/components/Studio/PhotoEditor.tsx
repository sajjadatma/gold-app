import { Eye, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react"
import { useId, useState } from "react"
import type { PhotoAdjustments } from "@/client"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toPersianDigits } from "@/lib/persianNumber"
import { zar } from "./SmartPicker"

export type Edit = { adjustments: PhotoAdjustments } | { instruction: string }
const formats = {
  "1:1": "مربع",
  "4:5": "پست",
  "9:16": "استوری",
  "16:9": "افقی",
}
const tools = {
  brightness: "روشنایی",
  contrast: "کنتراست",
  warmth: "گرمی رنگ",
  saturation: "اشباع رنگ",
  sharpness: "وضوح",
  zoom: "بزرگ‌نمایی",
  x: "جابه‌جایی افقی",
  y: "جابه‌جایی عمودی",
}
const scenePrompts = [
  "پس‌زمینه را ساده و روشن کن",
  "نور طبیعی پنجره اضافه کن",
  "اشیای اضافی را حذف کن",
  "فضا را به یک گالری مدرن تغییر بده",
]
const prompts = [
  ...scenePrompts,
  "لباس مدل را مشکی کن",
  "حالت دست را طبیعی‌تر کن",
]
type Ratio = PhotoAdjustments["ratio"]
type Settings = Required<PhotoAdjustments>

export function PhotoEditor({
  src,
  ratio,
  cost,
  locked = false,
  pending,
  error,
  submit,
  close,
}: {
  src: string
  ratio: string
  cost?: number
  locked?: boolean
  pending: boolean
  error?: string
  submit: (edit: Edit) => void
  close: () => void
}) {
  const initial: Settings = {
    ratio: ratio in formats ? (ratio as Ratio) : "1:1",
    brightness: 0,
    contrast: 0,
    warmth: 0,
    saturation: 0,
    sharpness: 0,
    x: 50,
    y: 50,
    zoom: 100,
  }
  const [a, set] = useState(initial)
  const [ai, mode] = useState(false)
  const [before, compare] = useState(false)
  const [text, write] = useState("")
  const [loaded, ready] = useState<boolean | null>(null)
  const filter = useId()
  const preview = before || ai ? initial : a
  const [w, h] = preview.ratio.split(":").map(Number)
  const z = preview.zoom / 100
  const c = 1 + preview.contrast / 100
  const shift = (1 - c) / 2 + preview.brightness / 255
  const warm = preview.warmth / 510
  const sharp = preview.sharpness / 100
  const dirty = JSON.stringify(a) !== JSON.stringify(initial)
  return (
    <div
      dir="rtl"
      className="grid min-w-0 items-start gap-4 @[780px]:grid-cols-[1.2fr_1fr] @[780px]:gap-6"
    >
      <div
        className={`top-[76px] z-10 grid min-w-0 justify-items-center gap-2 rounded-2xl border bg-card p-2 @[780px]:sticky @[780px]:top-28 ${ai ? "" : "[@media(min-height:660px)]:sticky"}`}
      >
        <div className="grid w-full place-items-center overflow-hidden rounded-xl bg-muted [container-type:size] h-[26dvh] @[780px]:h-[min(56dvh,510px)]">
          <div
            dir="ltr"
            className="relative overflow-hidden"
            style={{
              aspectRatio: w / h,
              width: `min(100cqw, ${(100 * w) / h}cqh)`,
            }}
          >
            <img
              alt="پیش‌نمایش ویرایش"
              src={src}
              onLoad={() => ready(true)}
              onError={() => ready(false)}
              className="absolute max-w-none object-cover"
              style={{
                width: z * 100 + "%",
                height: z * 100 + "%",
                left: (1 - z) * preview.x + "%",
                top: (1 - z) * preview.y + "%",
                objectPosition: preview.x + "% " + preview.y + "%",
                filter: ai || before ? "none" : `url(#${filter})`,
              }}
            />
          </div>
          <svg width="0" height="0" className="absolute" aria-hidden="true">
            <filter id={filter} colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation="1" result="blur" />
              <feComposite
                in="SourceGraphic"
                in2="blur"
                operator="arithmetic"
                k2={1 + sharp}
                k3={-sharp}
              />
              <feColorMatrix
                type="saturate"
                values={String(1 + preview.saturation / 100)}
              />
              <feColorMatrix
                values={`${c} 0 0 0 ${shift + warm} 0 ${c} 0 0 ${shift} 0 0 ${c} 0 ${shift - warm} 0 0 0 1 0`}
              />
            </filter>
          </svg>
        </div>
        {loaded === false && (
          <p role="alert">عکس بارگیری نشد. دوباره وارد ویرایش شو.</p>
        )}
        {!ai && (
          <div className="flex w-full justify-between">
            <Button
              variant="ghost"
              disabled={!dirty}
              aria-pressed={before}
              onClick={() => compare(!before)}
            >
              <Eye />
              {before ? "نمایش ویرایش" : "نمایش قبل"}
            </Button>
            <Button
              variant="ghost"
              disabled={!dirty || pending}
              onClick={() => {
                set(initial)
                compare(false)
              }}
            >
              <RotateCcw />
              بازنشانی
            </Button>
          </div>
        )}
      </div>
      <fieldset
        disabled={pending}
        className="grid min-w-0 gap-4 rounded-2xl border bg-card p-4"
      >
        {locked && (
          <p className="text-sm leading-6 text-muted-foreground">
            ویرایش فقط روی پس‌زمینه اعمال می‌شود. در خروجی، قطعه با رنگ اصلی و
            متناسب با کادر در مرکز قرار می‌گیرد. پیش‌نمایش تقریبی است.
          </p>
        )}
        <div className="grid grid-cols-2 rounded-full bg-muted p-1">
          <Button
            variant={ai ? "ghost" : "secondary"}
            aria-pressed={!ai}
            onClick={() => mode(false)}
          >
            <SlidersHorizontal />
            دستی
          </Button>
          <Button
            variant={ai ? "secondary" : "ghost"}
            aria-pressed={ai}
            onClick={() => {
              mode(true)
              compare(false)
            }}
          >
            <Sparkles />
            هوشمند
          </Button>
        </div>
        {ai ? (
          <>
            <label
              htmlFor="photo-instruction"
              className="grid gap-2 text-sm font-semibold"
            >
              چه چیزی تغییر کند؟
              <Textarea
                id="photo-instruction"
                value={text}
                maxLength={500}
                rows={4}
                placeholder={
                  locked
                    ? "مثلاً پس‌زمینه را مخمل سبز کن"
                    : "مثلاً فنجان را حذف کن و رنگ لباس را کرم کن"
                }
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {(locked ? scenePrompts : prompts).map((s) => (
                <Button
                  key={s}
                  className="min-h-11 h-auto whitespace-normal px-3 py-2 text-xs"
                  variant="outline"
                  disabled={text.includes(s) || text.length + s.length > 498}
                  onClick={() =>
                    write([text.trim(), s].filter(Boolean).join("، "))
                  }
                >
                  {s}
                </Button>
              ))}
            </div>
            <p className="text-sm leading-6 text-muted-foreground">
              عکس فعلی همراه با عکس‌های مرجع محصول ارسال می‌شود. بعد از ویرایش،
              جزئیات طلا را با اصل مقایسه کن.
            </p>
            {!cost && (
              <p role="alert">در حال حاضر ویرایش هوشمند در دسترس نیست.</p>
            )}
          </>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(formats) as Ratio[]).map((r) => (
                <button
                  type="button"
                  key={r}
                  className="apple-press grid cursor-pointer rounded-xl border py-2 text-xs aria-pressed:border-primary aria-pressed:bg-secondary"
                  aria-pressed={a.ratio === r}
                  onClick={() => {
                    set({ ...a, ratio: r })
                    compare(false)
                  }}
                >
                  {formats[r]}
                  <bdi dir="ltr">{r}</bdi>
                </button>
              ))}
            </div>
            <div>
              {(Object.keys(tools) as (keyof typeof tools)[]).map((k) => {
                const offset = k === "x" || k === "y"
                if (offset && a.zoom === 100) {
                  const [sw, sh] = initial.ratio.split(":").map(Number)
                  if (k === "x" ? sw / sh <= w / h : sw / sh >= w / h)
                    return null
                }
                return (
                  <label
                    key={k}
                    className="grid min-h-11 grid-cols-[6rem_minmax(0,1fr)_2rem] items-center gap-2 text-sm"
                  >
                    {tools[k]}
                    <input
                      dir="ltr"
                      type="range"
                      aria-label={tools[k]}
                      className="h-10 w-full scroll-mt-[calc(26dvh+10rem)] cursor-pointer accent-primary"
                      min={
                        k === "zoom"
                          ? 100
                          : offset || k === "sharpness"
                            ? 0
                            : -50
                      }
                      max={
                        k === "zoom"
                          ? 200
                          : offset || k === "sharpness"
                            ? 100
                            : 50
                      }
                      value={a[k]}
                      onChange={(e) => {
                        compare(false)
                        set({ ...a, [k]: Number(e.target.value) })
                      }}
                    />
                    <bdi
                      dir="ltr"
                      className="text-xs tabular-nums text-muted-foreground"
                    >
                      {toPersianDigits(String(a[k]))}
                    </bdi>
                  </label>
                )
              })}
            </div>
          </>
        )}
        <p className="text-xs leading-5 text-muted-foreground">
          {ai && dirty
            ? "برای اعمال تغییرات دستی، ابتدا نسخهٔ دستی را ذخیره کن."
            : "نسخهٔ قبلی دست‌نخورده می‌ماند."}
        </p>
        {error && <p role="alert">{error}</p>}
        <Button
          disabled={!loaded || pending || (ai ? !text.trim() || !cost : !dirty)}
          onClick={() =>
            submit(ai ? { instruction: text.trim() } : { adjustments: a })
          }
        >
          {pending
            ? "در حال ثبت…"
            : ai
              ? "ویرایش هوشمند · " + zar(cost)
              : "ذخیره نسخه جدید · رایگان"}
        </Button>
        <Button variant="ghost" onClick={close}>
          انصراف
        </Button>
      </fieldset>
    </div>
  )
}
