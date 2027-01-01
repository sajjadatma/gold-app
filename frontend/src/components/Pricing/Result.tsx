import { Copy, Share2 } from "lucide-react"
import { toast } from "sonner"
import type { GoldQuote, QuoteInput } from "@/client"
import { Button } from "@/components/ui/button"
import { directions, fa, message, modes, toman } from "./values"

export function Breakdown({
  input,
  quote,
}: {
  input: QuoteInput
  quote?: GoldQuote
}) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-3 font-bold">ریز محاسبات</summary>
      {(["buy", "sell"] as const).map((side) =>
        input[side].map((item, i) => {
          const line = quote?.[side][i]
          const rows = [
            ["وزن کل", fa(item.gross) + " گرم"],
            ["سنگ و متعلقات", fa(item.accessory) + " گرم"],
            ["وزن خالص", line ? fa(line.net) + " گرم" : "—"],
            ["عیار", fa(item.purity)],
            ...(side === "buy" ? [["مبنای خرید", fa(item.purchase)]] : []),
            ["هر گرم", line ? toman(line.gram) : "—"],
            ["ارزش طلا", line ? toman(line.gold) : "—"],
            ...(side === "buy"
              ? [
                  [
                    "کسورات · " +
                      (item.deduction_type === "percentage"
                        ? fa(item.deduction) + "٪"
                        : "ثابت"),
                    line ? toman(line.deduction) : "—",
                  ],
                ]
              : [
                  [
                    "اجرت · " +
                      (item.fee_type === "percentage"
                        ? fa(item.fee) + "٪"
                        : item.fee_type === "fixed"
                          ? "ثابت"
                          : toman(item.fee) + " گرمی"),
                    line ? toman(line.fee) : "—",
                  ],
                  [
                    "سود · " + fa(item.profit) + "٪",
                    line ? toman(line.profit) : "—",
                  ],
                  [
                    "مالیات · " + fa(item.tax) + "٪",
                    line ? toman(line.tax) : "—",
                  ],
                  ["تخفیف", toman(item.discount)],
                ]),
            ["مبلغ قطعه", line ? toman(line.total) : "—"],
          ]
          return (
            <div
              key={side + i}
              className="mb-3 grid gap-2 rounded-xl bg-muted/50 p-3"
            >
              <strong className="break-words">
                {modes[side]} · {item.name || "قطعه " + fa(i + 1)}
              </strong>
              {rows.map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-1">
                  <span className="text-muted-foreground">{k}</span>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          )
        }),
      )}
    </details>
  )
}

async function transfer(text: string, share: boolean) {
  if (share && navigator.share) {
    try {
      await navigator.share({ text })
      return true
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return false
    }
  }
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const el = document.createElement("textarea")
    el.value = text
    document.body.append(el)
    el.select()
    try {
      if (!document.execCommand("copy")) throw Error()
    } finally {
      el.remove()
    }
  }
  toast.success("قیمت کپی شد.", { position: "top-center", duration: 1500 })
  return true
}

export function Result({
  quote: q,
  mode = q?.inputs.mode,
  status,
  save,
  reuse,
}: {
  quote?: GoldQuote
  mode?: QuoteInput["mode"]
  status?: string
  save?: (q: GoldQuote) => void
  reuse?: () => void
}) {
  async function send(share: boolean) {
    if (!q) return
    try {
      if (await transfer(message(q), share)) save?.(q)
    } catch {
      toast.error("کپی قیمت ممکن نشد. دسترسی مرورگر را بررسی کنید.")
    }
  }
  return (
    <div className="apple-card sticky top-20 z-10 order-first grid min-w-0 self-start gap-3 rounded-[22px] border border-primary/25 bg-card p-3 shadow-lg md:top-28 @[50rem]:order-none @[50rem]:gap-5 @[50rem]:p-5 [@media(max-height:560px)]:static">
      <h2 className="hidden border-b pb-4 text-lg font-bold @[50rem]:block">
        خلاصهٔ استعلام
      </h2>
      <div
        aria-live="polite"
        className={
          mode === "exchange"
            ? "grid min-h-20 content-center gap-1"
            : "grid min-h-14 content-center gap-1"
        }
      >
        {q ? (
          <>
            {q.inputs.mode === "exchange" && (
              <div className="flex flex-wrap justify-between gap-1 text-xs">
                <span>خرید {toman(q.buy_total)}</span>
                <span>فروش {toman(q.sell_total)}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
              <span>{directions[q.direction]}</span>
              <span>
                خالص {fa(q.weight)} گرم · اعتبار {fa(q.inputs.minutes)} دقیقه
              </span>
            </div>
            <strong className="break-words text-2xl text-primary tabular-nums sm:text-3xl">
              {toman(q.total)}
            </strong>
          </>
        ) : (
          <p className="text-sm">{status}</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={!q} onClick={() => send(false)}>
          <Copy />
          کپی قیمت
        </Button>
        <Button disabled={!q} variant="outline" onClick={() => send(true)}>
          <Share2 />
          اشتراک‌گذاری
        </Button>
      </div>
      {reuse && (
        <Button variant="secondary" onClick={reuse}>
          استفاده با نرخ فعلی
        </Button>
      )}
    </div>
  )
}
