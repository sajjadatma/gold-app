import { Check, Palette, RotateCcw, Upload, X } from "lucide-react"
import { useRef, useState } from "react"
import type { BrandKit, KitInput } from "@/client"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import "./brandKit.css"

import { styles } from "./styles"

const defaults = {
  primary: "#40332A",
  secondary: "#B18B51",
  background: "#FAF6EF",
  persian_font: "Arad",
  english_font: "Fraunces Variable",
  visual_style: "minimal",
} satisfies BrandKit
const colors = {
  primary: "رنگ اصلی",
  secondary: "رنگ مکمل",
  background: "رنگ پس‌زمینه",
}
const hex = /^#[0-9a-f]{6}$/i
const fonts = {
  persian_font: { Arad: "آراد", Vazirmatn: "وزیرمتن" },
  english_font: {
    "Fraunces Variable": "Fraunces",
    "Manrope Variable": "Manrope",
  },
}
const validLogo = "لوگو باید فایل PNG یا SVG معتبر و حداکثر ۲ مگابایت باشد."

async function loadLogo(file: File) {
  const type = file.name.toLowerCase().endsWith(".png")
    ? "image/png"
    : file.name.toLowerCase().endsWith(".svg")
      ? "image/svg+xml"
      : null
  if (!type || file.type !== type || !file.size || file.size > 2097152)
    throw new Error(validLogo)
  if (type === "image/png") {
    const bytes = new DataView(await file.slice(0, 24).arrayBuffer())
    if (
      bytes.byteLength < 24 ||
      bytes.getUint32(0) !== 0x89504e47 ||
      bytes.getUint32(4) !== 0x0d0a1a0a ||
      bytes.getUint32(16) * bytes.getUint32(20) > 16000000
    )
      throw new Error(validLogo)
  }
  if (type === "image/svg+xml") {
    const xml = await file.text()
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error(validLogo)
    const root = new DOMParser().parseFromString(
      xml,
      "image/svg+xml",
    ).documentElement
    if (
      root.localName !== "svg" ||
      root.namespaceURI !== "http://www.w3.org/2000/svg" ||
      root.querySelectorAll("*").length > 9999 ||
      root.querySelector(
        "script,foreignObject,style,animate,set,iframe,use,image",
      ) ||
      [root, ...root.querySelectorAll("*")].some((node) =>
        Array.from(node.attributes).some(
          (attr) =>
            /^(on|href|src|style|base)/i.test(attr.localName) ||
            (/url\(/i.test(attr.value) && !/^url\(#[\w-]+\)$/.test(attr.value)),
        ),
      )
    )
      throw new Error(validLogo)
  }
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
  const img = new Image()
  img.src = url
  await img.decode()
  if (img.naturalWidth * img.naturalHeight > 16000000)
    throw new Error(validLogo)
  return url
}

type Props = {
  initial?: BrandKit
  initialName?: string
  initialLogo?: string
  existing?: boolean
  readOnly?: boolean
  onSave: (name: string, values: KitInput) => Promise<void>
}

export function BrandKitForm({
  initial,
  initialName = "",
  initialLogo,
  existing = false,
  readOnly = false,
  onSave,
}: Props) {
  const [name, setName] = useState(initialName)
  const [kit, setKit] = useState<KitInput>({ ...defaults, ...initial })
  const [story, setStory] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [logo, setLogo] = useState(initialLogo)
  const picker = useRef<HTMLInputElement>(null)
  const index = Object.keys(styles).indexOf(kit.visual_style ?? "minimal")
  const position = `${(index % 3) * 50}% ${index > 2 ? 100 : 0}%`
  const invalid = Object.keys(colors).some(
    (key) => !hex.test(kit[key as keyof typeof colors] ?? ""),
  )
  const update = (changes: KitInput) => {
    setKit((current) => ({ ...current, ...changes }))
    setError("")
  }
  async function upload(file?: File) {
    if (!file || uploading || busy || readOnly) return
    setUploading(true)
    try {
      const url = await loadLogo(file)
      setLogo(url)
      update({ logo: url, logo_id: null })
    } catch {
      setError(validLogo)
    } finally {
      setUploading(false)
    }
  }
  return (
    <div
      dir="rtl"
      lang="fa"
      className="kit mx-auto w-full max-w-[80rem] space-y-6"
    >
      <PageHeader
        icon={Palette}
        title="هویت برند"
        subtitle="ظاهر برندتان را یک‌بار تنظیم کنید تا در تمام محتواهایتان هماهنگ باشد."
        actions={
          <>
            <div aria-hidden className="flex gap-1">
              {(Object.keys(colors) as (keyof typeof colors)[]).map((key) => (
                <span
                  key={key}
                  className="size-10 rounded-full border-[3px] border-card shadow-sm transition-colors"
                  style={{
                    backgroundColor: hex.test(kit[key] ?? "")
                      ? kit[key]
                      : defaults[key],
                  }}
                />
              ))}
            </div>
            <Button
              variant="outline"
              asChild
              className="min-h-11 @[54rem]:hidden"
            >
              <a href="#kit-preview">پیش‌نمایش زنده</a>
            </Button>
          </>
        }
      />
      <div className="grid min-w-0 items-start gap-6 @[54rem]:grid-cols-[minmax(0,1.35fr)_minmax(290px,1fr)]">
        <form
          className="apple-card @container/kit min-w-0 rounded-[22px] bg-card p-4 sm:p-6"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!name.trim() || invalid || busy || uploading || readOnly) return
            setBusy(true)
            setError("")
            try {
              await onSave(name.trim(), kit)
              setName(name.trim())
              setKit((values) => ({
                ...values,
                logo: undefined,
                logo_id: undefined,
              }))
            } catch {
              setError(
                "ذخیره انجام نشد. نام، رنگ‌ها و فایل لوگو را بررسی کنید و دوباره تلاش کنید.",
              )
            } finally {
              setBusy(false)
            }
          }}
        >
          <fieldset disabled={readOnly || busy} className="min-w-0 space-y-5">
            <section>
              <h2>اطلاعات برند</h2>
              <label htmlFor="kit-brand-name" className="grid gap-2">
                نام برند
                <Input
                  id="kit-brand-name"
                  required
                  maxLength={255}
                  value={name}
                  placeholder="مثلاً زرنگار"
                  onChange={(e) => {
                    setName(e.target.value)
                  }}
                />
              </label>
              {name && !name.trim() && (
                <p role="alert">نام برند را وارد کنید.</p>
              )}
            </section>
            <section>
              <h2>لوگو</h2>
              <fieldset
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed bg-muted/40 p-3"
                aria-label="لوگو"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  void upload(e.dataTransfer.files[0])
                }}
              >
                <input
                  ref={picker}
                  hidden
                  type="file"
                  aria-label="فایل لوگو"
                  accept="image/png,image/svg+xml"
                  onChange={(e) => {
                    void upload(e.target.files?.[0])
                    e.target.value = ""
                  }}
                />
                {logo && (
                  <img
                    src={logo}
                    alt="لوگوی برند"
                    className="size-14 rounded-lg bg-white object-contain"
                  />
                )}
                <div className="min-w-[124px] flex-1">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploading}
                    onClick={() => picker.current?.click()}
                  >
                    <Upload />
                    {uploading
                      ? "در حال بررسی…"
                      : logo
                        ? "تغییر لوگو"
                        : "بارگذاری لوگو"}
                  </Button>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    PNG یا SVG تا ۲ مگابایت
                  </p>
                </div>
                {(logo || kit.logo_id) && (
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      setLogo(undefined)
                      update({ logo: null, logo_id: null })
                    }}
                  >
                    <X />
                    حذف لوگو
                  </Button>
                )}
              </fieldset>
            </section>
            <section>
              <h2>پالت رنگ</h2>
              <div className="grid grid-cols-1 gap-3 @[26rem]/kit:grid-cols-3">
                {(Object.keys(colors) as (keyof typeof colors)[]).map((key) => {
                  const value = kit[key] ?? ""
                  const ok = hex.test(value)
                  return (
                    <div key={key}>
                      <label htmlFor={key}>{colors[key]}</label>
                      <div
                        dir="ltr"
                        className="mt-2 flex flex-wrap items-center gap-1 rounded-2xl border bg-background p-1"
                      >
                        <input
                          type="color"
                          className="size-12 shrink-0 cursor-pointer @[26rem]/kit:h-16 @[26rem]/kit:w-full"
                          aria-label={`انتخاب ${colors[key]}`}
                          value={ok ? value : defaults[key]}
                          onChange={(e) =>
                            update({ [key]: e.target.value.toUpperCase() })
                          }
                        />
                        <input
                          className="h-11 min-w-0 flex-1 ps-1 font-mono text-sm"
                          id={key}
                          maxLength={7}
                          value={value}
                          aria-invalid={!ok}
                          aria-describedby={ok ? undefined : `${key}-error`}
                          inputMode="text"
                          spellCheck={false}
                          onChange={(e) =>
                            update({ [key]: e.target.value.toUpperCase() })
                          }
                        />
                        <button
                          type="button"
                          className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
                          title="بازنشانی"
                          aria-label={`بازنشانی ${colors[key]}`}
                          onClick={() => update({ [key]: defaults[key] })}
                        >
                          <RotateCcw size={15} />
                        </button>
                      </div>
                      {!ok && (
                        <p
                          role="alert"
                          id={`${key}-error`}
                          className="mt-1 text-xs text-destructive"
                        >
                          کد شش‌رقمی مثل ‎#40332A وارد کنید.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
            <section>
              <h2>فونت‌ها</h2>
              <div className="grid gap-3 @[24rem]/kit:grid-cols-2">
                {(["persian_font", "english_font"] as const).map((key) => (
                  <div className="grid min-w-0 gap-2" key={key}>
                    <label htmlFor={`font-${key}`}>
                      {key === "persian_font" ? "فونت فارسی" : "فونت انگلیسی"}
                    </label>
                    <Select
                      value={kit[key]}
                      onValueChange={(value) => update({ [key]: value })}
                      disabled={readOnly}
                    >
                      <SelectTrigger
                        id={`font-${key}`}
                        style={{ fontFamily: kit[key] }}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(fonts[key]).map(([family, label]) => (
                          <SelectItem key={family} value={family}>
                            <span style={{ fontFamily: family }}>{label}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span
                      style={{ fontFamily: kit[key] }}
                      className="text-base"
                    >
                      {key === "persian_font" ? "درخشش طلا" : "Fine Jewelry"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
            <fieldset>
              <legend>سبک بصری</legend>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(styles).map(([key, label], i) => (
                  <label
                    key={key}
                    className="relative min-w-0 cursor-pointer text-center"
                  >
                    <input
                      type="radio"
                      name="visual-style"
                      className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                      value={key}
                      checked={key === kit.visual_style}
                      onChange={() =>
                        update({
                          visual_style: key as KitInput["visual_style"],
                        })
                      }
                    />
                    <span
                      className="kit-photo mb-2 block aspect-square rounded-xl peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-2 peer-checked:ring-offset-card peer-focus-visible:outline-4"
                      style={{
                        backgroundPosition: `${(i % 3) * 50}% ${i > 2 ? 100 : 0}%`,
                      }}
                    />
                    {kit.visual_style === key && (
                      <span className="pointer-events-none selection-check absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check size={15} />
                      </span>
                    )}
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </fieldset>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t pt-4">
            {readOnly ? (
              <p>فقط مالک برند می‌تواند تغییرات را ذخیره کند.</p>
            ) : (
              <Button
                className="w-full sm:w-auto"
                disabled={busy || uploading || !name.trim() || invalid}
                type="submit"
              >
                {busy
                  ? "در حال ذخیره…"
                  : existing
                    ? "ذخیره تغییرات"
                    : "ایجاد برند"}
              </Button>
            )}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
          </div>
        </form>
        <aside
          id="kit-preview"
          aria-labelledby="kit-preview-heading"
          tabIndex={-1}
          className="apple-card @container/kit min-w-0 rounded-[22px] bg-card p-4 sm:p-5 scroll-mt-24 @[54rem]:sticky @[54rem]:top-28"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="kit-preview-heading" className="mb-0!">
              پیش‌نمایش زنده
            </h2>
            <div className="flex rounded-full bg-muted p-1">
              {["پست", "استوری"].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  className="min-h-11 rounded-full px-4 aria-pressed:bg-card aria-pressed:shadow-sm"
                  aria-pressed={story === Boolean(i)}
                  onClick={() => setStory(Boolean(i))}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            data-testid="kit-preview"
            className="mx-auto flex flex-col items-center justify-center overflow-hidden rounded-xl text-center"
            style={{
              containerType: "inline-size",
              aspectRatio: story ? "9/16" : "4/5",
              maxWidth: story ? "min(32vh, 100%)" : "min(46vh, 100%)",
              backgroundColor: hex.test(kit.background ?? "")
                ? kit.background
                : defaults.background,
              color: hex.test(kit.primary ?? "")
                ? kit.primary
                : defaults.primary,
            }}
          >
            {logo && (
              <img
                alt=""
                className="mb-[3cqw] h-[11cqw] w-[42%] shrink-0 object-contain"
                src={logo}
              />
            )}
            <div
              className="kit-photo aspect-square shrink-0 rounded-[4cqw]"
              style={{
                backgroundPosition: position,
                width: story ? "88%" : logo ? "75%" : "83%",
              }}
            />
            <div
              style={{
                backgroundColor: hex.test(kit.secondary ?? "")
                  ? kit.secondary
                  : defaults.secondary,
              }}
              className="my-[4cqw] h-[0.7cqw] w-1/6"
            />
            <strong
              dir="auto"
              className="line-clamp-2 w-[90%] wrap-anywhere text-[7cqw] leading-tight"
              style={{
                fontFamily: `"${kit.persian_font}",Vazirmatn,sans-serif`,
              }}
            >
              {name.trim() || "نام برند"}
            </strong>
            <span
              dir="ltr"
              className="mt-[2cqw] text-[3.5cqw] tracking-[0.25em]"
              style={{ fontFamily: `"${kit.english_font}",serif` }}
            >
              FINE JEWELRY
            </span>
          </div>
        </aside>
      </div>
    </div>
  )
}
