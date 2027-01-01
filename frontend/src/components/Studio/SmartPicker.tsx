import { Check } from "lucide-react"
import { useState } from "react"
import type { SmartInput } from "@/client"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useI18n } from "@/i18n"
import { toPersianDigits } from "@/lib/persianNumber"

export const styles = {
  studio: ["Studio light", 0],
  luxury: ["Luxury", 1],
  minimal: ["Minimal", 2],
  nature: ["Nature", 5],
  creative: ["Advertising", 8],
  model: ["On model", 6],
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
  return n == null ? "…" : toPersianDigits(String(Math.floor(n))) + " زر"
}

export function SmartPicker({
  ready,
  category,
  preview,
  final,
  disabled,
  submit,
  classic,
}: {
  ready: boolean
  category?: string
  preview?: number
  final?: number
  disabled: boolean
  submit: (plan: SmartInput, notes: string) => void
  classic: () => void
}) {
  const { t, language, formatNumber } = useI18n()
  const cost = (amount?: number) =>
    language === "fa"
      ? zar(amount)
      : amount == null
        ? "…"
        : formatNumber(Math.floor(amount)) + " Zar"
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
          const [label, i] = styles[key]
          return (
            <button
              type="button"
              key={key}
              aria-pressed={key === style}
              onClick={() => choose(key)}
              className="apple-press group relative min-w-0 cursor-pointer overflow-hidden rounded-[14px] border bg-background text-sm hover:border-primary focus-visible:ring-2 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:font-bold aria-pressed:ring-1 aria-pressed:ring-primary"
            >
              <span
                className="relative block aspect-square overflow-hidden bg-muted motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
                style={{
                  backgroundImage:
                    "url(/studio/" +
                    (i === 8 ? "campaign" : i < 4 ? "surfaces" : "details") +
                    ".webp)",
                  backgroundSize: i === 8 ? "cover" : "202% 202%",
                  backgroundPosition:
                    i === 8
                      ? "center"
                      : (i % 2 ? "right" : "left") +
                        " " +
                        (i % 4 >= 2 ? "bottom" : "top"),
                }}
              >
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
        <Button variant="ghost" onClick={classic} className="mb-3">
          {t("Classic studio")}
        </Button>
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
          {t("When enabled, visual checks use additional provider credits.")}
        </p>
      </div>
    </section>
  )
}
