import { ChevronDown } from "lucide-react"
import { toPersianDigits } from "@/lib/persianNumber"

const tips: Record<string, string> = {
  ring: "رکاب و سطح انگشتر را کامل بگیر. از کنار، ارتفاع نگین و ضخامت رکاب را نشان بده.",
  bracelet:
    "دستبند را کامل در کادر بگذار. از کنار، شکل حلقه‌ها و از نزدیک، قفل را نشان بده.",
  bangle: "النگو را کامل نشان بده. از کنار، ضخامت و فرم لبه‌ها را بگیر.",
  earrings:
    "هر دو گوشواره را کنار هم بگذار. از کنار و پشت، پایه و قفل را نشان بده.",
  necklace:
    "گردنبند را کامل پهن کن. از سه‌رخ، اتصال آویز و از نزدیک، بافت زنجیر را نشان بده.",
  pendant:
    "طرح آویز را از روبه‌رو بگیر. از کنار ضخامت و از پشت حلقهٔ اتصال را نشان بده.",
  set: "همهٔ قطعه‌های سرویس را در هر عکس کنار هم نگه دار و زاویهٔ دوربین را تغییر بده.",
}

// Front silhouettes and their side profiles, drawn about the centre of the view.
const silhouettes: Record<string, [string, string]> = {
  ring: [
    "M-10 -19 A21 21 0 1 0 10 -19 M-8 -15 A17 17 0 1 0 8 -15 M-10 -19 L-6 -25 H6 L10 -19 L0 -10 Z M-10 -19 H10",
    "M-4 -15 H4 V21 H-4 Z M-8 -23 H8 L4 -15 H-4 Z",
  ],
  bracelet: [
    "M0 -19 A21 19 0 1 1 -1 -19 Z M0 -14 A16 14 0 1 1 -1 -14 Z M-4 -20 H4 V-13 H-4 Z M-21 0 H-16 M21 0 H16 M0 14 V19 M14 14 L11 10 M-14 14 L-11 10",
    "M-4 -20 H4 V20 H-4 Z M-4 -12 H4 M-4 -4 H4 M-4 4 H4 M-4 12 H4",
  ],
  bangle: [
    "M0 -21 A21 21 0 1 1 -1 -21 Z M0 -17 A17 17 0 1 1 -1 -17 Z",
    "M-5 -21 H5 V21 H-5 Z",
  ],
  necklace: [
    "M-22 -22 Q-19 4 0 10 Q19 4 22 -22 M0 10 L6 17 L0 24 L-6 17 Z",
    "M-4 -22 Q-6 0 0 10 L3 22 H-2 L0 10 Q7 0 4 -22",
  ],
  pendant: [
    "M-4 -22 H4 L2 -14 H-2 Z M0 -14 Q-29 18 0 22 Q29 18 0 -14 Z",
    "M-2 -22 H3 V-14 H-2 Z M-2 -14 Q8 15 0 22 H-3 V-14 Z",
  ],
  earrings: [
    "M-13 -16 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M5 -16 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M-9 -12 V-6 L-16 11 L-9 21 L-2 11 L-9 -6 M9 -12 V-6 L2 11 L9 21 L16 11 L9 -6",
    "M-5 -19 H0 V-12 H-5 Z M0 -16 H12 M8 -20 V-12 M-3 -12 L-6 11 L-3 21 L0 11 Z",
  ],
}

export function PhotoGuide({
  category,
  count,
}: {
  category?: string
  count: number
}) {
  const shape = silhouettes[category ?? ""] ?? silhouettes.ring
  const total = Math.min(count, 5)
  return (
    <details
      dir="rtl"
      className="group col-span-full min-w-0 rounded-xl border bg-muted/20 px-3"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm [&::-webkit-details-marker]:hidden">
        <span className="font-medium">راهنمای زاویه‌ها</span>
        <span className="ms-auto text-xs text-muted-foreground">
          {toPersianDigits(String(total))} از ۵ عکس
        </span>
        <span className="flex gap-1" aria-hidden>
          {[1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className={
                i <= total
                  ? "h-2 w-2 rounded-full bg-primary"
                  : "h-2 w-2 rounded-full border border-muted-foreground/60"
              }
            />
          ))}
        </span>
        <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
      </summary>
      <div className="grid gap-3 border-t py-3 text-sm leading-6">
        <p>
          یک عکس کافی است. برای ثبت بهتر فرم محصول، این سه نما را پیشنهاد
          می‌کنیم.
        </p>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          {["روبه‌رو", "سه‌رخ ۴۵°", "از کنار"].map((label, i) => (
            <div key={label} className="rounded-lg bg-muted/60 p-2">
              <svg
                viewBox="0 0 80 60"
                aria-hidden
                className="mx-auto mb-1 h-14 max-w-full text-primary"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <g transform="translate(40 30)">
                  {i === 1 && (
                    <path
                      d={shape[0]}
                      transform="translate(4 0) scale(.72 1)"
                      opacity=".45"
                    />
                  )}
                  <path
                    d={i === 2 ? shape[1] : shape[0]}
                    transform={
                      i === 1 ? "translate(-2 0) scale(.72 1)" : undefined
                    }
                  />
                </g>
              </svg>
              {label}
            </div>
          ))}
        </div>
        <p>
          {tips[category ?? ""] ??
            "محصول را کامل در کادر نگه دار و زاویهٔ دوربین را تغییر بده."}
        </p>
        <p className="text-muted-foreground">
          نمای پشت و عکس نزدیک از جزئیات اختیاری‌اند. در همهٔ عکس‌ها از همان محصول
          و نور یکنواخت استفاده کن.
        </p>
      </div>
    </details>
  )
}
