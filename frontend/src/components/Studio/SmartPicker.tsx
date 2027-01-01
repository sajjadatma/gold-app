import { Check } from "lucide-react"
import { useState } from "react"
import type { SmartInput } from "@/client"
import { ImagePreview } from "@/components/Library/ImagePreview"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useI18n } from "@/i18n"
import { toLatinDigits, toPersianDigits } from "@/lib/persianNumber"

export const styles = {
  studio: "Studio light",
  luxury: "Luxury",
  minimal: "Minimal",
  nature: "Nature",
  creative: "Advertising",
  model: "On model",
  editorial: "Editorial still life",
  velvet: "Box and velvet",
  flatlay: "Flat lay",
} as const
const formats = {
  product: ["Product", 1080, 1080, "1:1"],
  post: ["Post", 1080, 1350, "4:5"],
  story: ["Story", 1080, 1920, "9:16"],
  custom: ["Custom size", 0, 0, "px"],
} as const
const categories = [
  "ring",
  "necklace",
  "pendant",
  "bracelet",
  "bangle",
  "earrings",
]
export function zar(n?: number) {
  return n == null ? "…" : `${toPersianDigits(String(Math.floor(n)))} زر`
}

export function SmartPicker({
  ready,
  category,
  preview,
  final,
  disabled,
  submit,
  defaultFormat = "product",
}: {
  ready: boolean
  category?: string
  preview?: number
  final?: number
  disabled: boolean
  submit: (plan: SmartInput, notes: string) => void
  defaultFormat?: keyof typeof formats
}) {
  const { t, language, formatNumber } = useI18n()
  const cost = (amount?: number) =>
    language === "fa"
      ? zar(amount)
      : amount == null
        ? "…"
        : `${formatNumber(Math.floor(amount))} Zar`
  const [format, setFormat] = useState<keyof typeof formats>(defaultFormat)
  const [size, setSize] = useState(["1200", "800"])
  const width = format === "custom" ? Number(size[0]) : formats[format][1]
  const height = format === "custom" ? Number(size[1]) : formats[format][2]
  const invalid =
    Math.min(width, height) < 320 ||
    Math.max(width, height) > 2048 ||
    Math.max(width, height) * 9 > Math.min(width, height) * 16
  const [style, choose] = useState<keyof typeof styles>("studio")
  const [piece, setPiece] = useState<SmartInput["category"]>()
  const [notes, setNotes] = useState("")
  const needsCategory =
    style === "model" && (!category || !categories.includes(category))
  return (
    <section className="grid min-w-0 gap-4">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-bold">
          {t("Choose a photography style")}
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          {t("Pick one of nine previews to create and edit your final image.")}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(styles) as (keyof typeof styles)[]).map((key) => {
          const label = styles[key]
          return (
            <div key={key} className="relative min-w-0">
              <button
                type="button"
                aria-pressed={key === style}
                onClick={() => choose(key)}
                className="apple-press block w-full group relative min-w-0 cursor-pointer overflow-hidden rounded-[14px] border bg-background text-sm hover:border-primary focus-visible:ring-2 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:font-bold aria-pressed:ring-1 aria-pressed:ring-primary"
              >
                <span className="relative block aspect-[4/3] overflow-hidden bg-muted motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]">
                  <img
                    src={`/studio/styles/${key}.jpg`}
                    alt=""
                    className="size-full object-cover"
                  />
                  {key === style && (
                    <Check
                      aria-hidden
                      className="selection-check absolute top-1.5 end-1.5 size-6 rounded-full bg-primary p-1 text-primary-foreground"
                    />
                  )}
                </span>
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/95 via-black/70 to-transparent px-1 pt-5 pb-2 text-center text-xs font-semibold text-white @sm:text-sm">
                  {t(label)}
                </span>
              </button>
              <ImagePreview iconOnly caption={t(label)}>
                <img src={`/studio/styles/${key}.jpg`} alt={t(label)} />
              </ImagePreview>
            </div>
          )
        })}
      </div>
      {needsCategory && (
        <Select
          value={piece ?? ""}
          onValueChange={(v) => setPiece(v as SmartInput["category"])}
        >
          <SelectTrigger aria-label={t("Jewelry type")}>
            <SelectValue placeholder={t("Choose a jewelry type")} />
          </SelectTrigger>
          <SelectContent>
            {categories.map((id) => (
              <SelectItem key={id} value={id}>
                {t(id)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <fieldset className="grid min-w-0 gap-2">
        <legend className="mb-2 text-sm font-bold">
          {t("Final image format")}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(formats) as (keyof typeof formats)[]).map((key) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between gap-1 rounded-xl border px-3 min-h-12 text-xs font-semibold has-checked:border-primary has-checked:bg-primary/10 has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-ring"
            >
              <input
                className="sr-only"
                type="radio"
                name="studio-format"
                checked={format === key}
                onChange={() => setFormat(key)}
              />
              {t(formats[key][0])}
              <bdi dir="ltr" className="font-normal">
                {formats[key][3]}
              </bdi>
            </label>
          ))}
        </div>
        {format === "custom" ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              {["Width (px)", "Height (px)"].map((label, i) => (
                <label
                  htmlFor={`studio-size-${i}`}
                  key={label}
                  className="grid gap-1 text-xs"
                >
                  {t(label)}
                  <Input
                    id={`studio-size-${i}`}
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={4}
                    value={size[i]}
                    onChange={(e) => {
                      const next = [...size]
                      next[i] = toLatinDigits(e.target.value).replace(
                        /[^0-9]/g,
                        "",
                      )
                      setSize(next)
                    }}
                  />
                </label>
              ))}
            </div>
            <p
              role="status"
              className={
                invalid
                  ? "text-sm text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {t("320–2048 px per side. Aspect ratio from 9:16 to 16:9.")}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t("Final image")} ·{" "}
            <bdi dir="ltr">
              {width} × {height} px
            </bdi>
          </p>
        )}
      </fieldset>
      <details className="border-y">
        <summary className="cursor-pointer py-3 pe-8 text-sm font-semibold">
          {t("Advanced settings")}
        </summary>
        <Textarea
          aria-label={t("Style notes")}
          className="mb-3"
          value={notes}
          maxLength={420}
          placeholder={t("For example, warmer lighting")}
          onChange={(e) => setNotes(e.target.value)}
        />
      </details>
      <div className="grid gap-2">
        {!ready && (
          <p className="text-sm text-muted-foreground">
            {t("Choose a photo or product to begin.")}
          </p>
        )}
        {disabled && (
          <p
            role="alert"
            className="rounded-[14px] bg-[var(--bad-bg)] p-3 text-sm text-[var(--bad)]"
          >
            {t("Image generation is currently unavailable.")}
          </p>
        )}
        <Button
          size="lg"
          disabled={
            invalid ||
            !ready ||
            disabled ||
            !preview ||
            !final ||
            (needsCategory && !piece)
          }
          onClick={() =>
            submit(
              {
                action: "start",
                style,
                output_width: width,
                output_height: height,
                category: needsCategory ? piece : null,
              },
              notes,
            )
          }
        >
          {t("Create 9 previews")} · {cost(preview)}
        </Button>
        <p className="text-center text-xs leading-6 text-muted-foreground">
          {t("Create final image")} · {cost(final)} · {t("Free manual editing")}
          <br />
          {style === "model"
            ? t("On-model photos recreate the jewelry.")
            : t(
                "Auto-lock uses a transparent or plain light background. Otherwise the jewelry is recreated.",
              )}
        </p>
      </div>
    </section>
  )
}
