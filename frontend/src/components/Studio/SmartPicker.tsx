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
import { toPersianDigits } from "@/lib/persianNumber"

export const styles = {
  studio: ["استودیویی", 0],
  luxury: ["لوکس", 1],
  minimal: ["مینیمال", 2],
  nature: ["طبیعت", 5],
  creative: ["تبلیغاتی", 8],
  model: ["روی مدل", 6],
} as const
const categories = {
  ring: "انگشتر",
  necklace: "گردنبند",
  pendant: "آویز",
  bracelet: "دستبند",
  bangle: "النگو",
  earrings: "گوشواره",
}
export function zar(n?: number) {
  return n == null ? "…" : toPersianDigits(String(n)) + " زر"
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
  const [style, choose] = useState<keyof typeof styles>("studio")
  const [piece, setPiece] = useState<SmartInput["category"]>()
  const [notes, setNotes] = useState("")
  const needsCategory =
    style === "model" && (!category || !(category in categories))
  return (
    <section dir="rtl" className="grid min-w-0 gap-4">
      <h2 className="font-heading text-lg font-semibold">
        سبک عکاسی را انتخاب کن
      </h2>
      <p className="text-sm leading-6 text-muted-foreground">
        ۹ پیشنهاد می‌بینی. بعد از انتخاب، می‌توانی عکس نهایی را بسازی و ویرایش
        کنی.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(styles) as (keyof typeof styles)[]).map((key) => {
          const [label, i] = styles[key]
          return (
            <button
              type="button"
              key={key}
              aria-pressed={key === style}
              onClick={() => choose(key)}
              className="apple-press cursor-pointer overflow-hidden rounded-xl border bg-background text-sm transition-colors hover:border-primary focus-visible:ring-2 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:ring-1 aria-pressed:ring-primary"
            >
              <span
                className="relative block aspect-square bg-muted"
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
                    className="absolute bottom-1 right-1 size-6 rounded-full bg-primary p-1 text-primary-foreground"
                  />
                )}
              </span>
              <span className="block py-2">{label}</span>
            </button>
          )
        })}
      </div>
      {needsCategory && (
        <Select
          value={piece ?? ""}
          onValueChange={(v) => setPiece(v as SmartInput["category"])}
        >
          <SelectTrigger aria-label="نوع زیورآلات">
            <SelectValue placeholder="نوع زیورآلات را انتخاب کن" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(categories).map(([id, label]) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <details className="border-y">
        <summary className="cursor-pointer py-3 text-sm">
          تنظیمات پیشرفته
        </summary>
        <Textarea
          aria-label="یادداشت سبک"
          className="mb-3"
          value={notes}
          maxLength={420}
          placeholder="مثلاً نور گرم‌تر باشد"
          onChange={(e) => setNotes(e.target.value)}
        />
        <Button variant="ghost" onClick={classic} className="mb-3">
          استودیوی کلاسیک
        </Button>
      </details>
      <div className="grid gap-2">
        {!ready && (
          <p className="text-sm text-muted-foreground">
            برای شروع، عکس یا محصول را انتخاب کن.
          </p>
        )}
        {disabled && <p role="alert">در حال حاضر امکان تولید عکس نیست.</p>}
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
          ساخت ۹ پیشنهاد · {zar(preview)}
        </Button>
        <p className="text-center text-xs leading-6 text-muted-foreground">
          ساخت عکس نهایی · {zar(final)} · ویرایش دستی رایگان
        </p>
      </div>
    </section>
  )
}
