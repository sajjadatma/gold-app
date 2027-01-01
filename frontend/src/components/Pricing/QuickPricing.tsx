import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Calculator, History, Plus, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  BrandsService,
  type GoldQuote,
  type PricingPreferences,
  type ProductPublic,
  type QuoteInput,
} from "@/client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { useBrand } from "@/hooks/useBrand"
import { Field } from "./Fields"
import { Item, productNote } from "./Item"
import { Breakdown, Result } from "./Result"
import { usePricing } from "./Settings"
import { dateLabel, directions, modes, newItem, toman, valid } from "./values"

export function QuickPricing({ product }: { product?: ProductPublic }) {
  const [open, set] = useState(false)
  const { brand, openStudio, isLoading } = useBrand()
  const start = useMutation({
    mutationFn: openStudio,
    onSuccess: () => set(true),
    onError: () => toast.error("باز کردن استعلام ممکن نشد."),
  })
  return (
    <>
      <Button
        type="button"
        aria-label="استعلام سریع"
        title="استعلام سریع"
        variant="outline"
        className={
          product
            ? ""
            : "size-11 shrink-0 p-0 @[56rem]/chrome:w-auto @[56rem]/chrome:px-4"
        }
        disabled={isLoading || start.isPending}
        onClick={() => (brand ? set(true) : start.mutate())}
      >
        <Calculator />
        <span className={product ? "" : "hidden @[56rem]/chrome:inline"}>
          استعلام سریع
        </span>
      </Button>
      {open && brand && (
        <Dialog open onOpenChange={set}>
          <DialogContent
            dir="rtl"
            className="flex max-h-[94dvh] flex-col gap-0 overflow-hidden p-0 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-[36rem]"
          >
            <DialogDescription className="sr-only">
              قیمت خرید، فروش و تعویض طلا به تومان
            </DialogDescription>
            <PricingBody key={brand.id} id={brand.id} product={product} />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

function PricingBody({ id, product }: { id: string; product?: ProductPublic }) {
  const query = usePricing(id)
  if (!query.data)
    return (
      <div className="p-6">
        <DialogTitle>استعلام سریع</DialogTitle>
        {query.isError ? (
          <Button onClick={() => query.refetch()}>تلاش دوباره</Button>
        ) : (
          "در حال دریافت تنظیمات…"
        )}
      </div>
    )
  return <CalculatorBody id={id} prefs={query.data} product={product} />
}

function CalculatorBody({
  id,
  prefs,
  product,
}: {
  id: string
  prefs: PricingPreferences
  product?: ProductPublic
}) {
  const path = { brand_id: id }
  const client = useQueryClient()
  const [mode, setMode] = useState<QuoteInput["mode"]>("sell")
  const [items, setItems] = useState(() => ({
    sell: [newItem(prefs, product)],
    buy: [newItem(prefs, product)],
  }))
  const [keys, setKeys] = useState({ sell: ["initial"], buy: ["initial"] })
  const [manual, setManual] = useState<string>()
  const [previous, setPrevious] = useState("")
  const [history, browse] = useState(false)
  const [saved, view] = useState<GoldQuote>()
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  const market = useQuery({
    queryKey: ["gold-rate", id],
    queryFn: async () => (await BrandsService.readGoldRate({ path })).data,
    retry: false,
    staleTime: 60000,
    refetchOnWindowFocus: false,
  })
  const live = market.data?.rate ? market.data : null
  const stale = live && now - Date.parse(live.updated) > 900000
  const rate = manual ?? (live && !stale && !market.isError ? live.rate : "")
  const input: QuoteInput = {
    rate,
    mode,
    sell: mode === "buy" ? [] : items.sell,
    buy: mode === "sell" ? [] : items.buy,
    minutes: prefs.minutes,
  }
  const canPrice = valid(input)
  const preview = useQuery({
    queryKey: ["quote", id, input],
    queryFn: async ({ signal }) =>
      (await BrandsService.priceGold({ body: input, path, signal })).data,
    enabled: canPrice && !history,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const q = canPrice ? preview.data : undefined
  const historyKey = ["gold-history", id]
  const recent = useQuery({
    queryKey: historyKey,
    queryFn: async () => (await BrandsService.pricingHistory({ path })).data,
    enabled: history,
    gcTime: 0,
  })
  const save = useMutation({
    mutationFn: (body: QuoteInput) =>
      BrandsService.priceGold({ path, body, query: { save: true } }),
    onSuccess: () => client.invalidateQueries({ queryKey: historyKey }),
    onError: () => toast.error("استعلام در تاریخچه ذخیره نشد."),
  })
  function reuse(entry: GoldQuote) {
    const { mode, sell, buy, rate } = entry.inputs
    setMode(mode)
    const next = {
      sell: sell.length ? sell : [newItem(prefs)],
      buy: buy.length ? buy : [newItem(prefs)],
    }
    setItems(next)
    setKeys({
      sell: next.sell.map(() => crypto.randomUUID()),
      buy: next.buy.map(() => crypto.randomUUID()),
    })
    setPrevious(rate)
    view(undefined)
    browse(false)
  }
  const error = (
    preview.error as { response?: { data?: { detail?: unknown } } } | null
  )?.response?.data
  const status = preview.isError
    ? typeof error?.detail === "string"
      ? error.detail
      : "محاسبه انجام نشد. مقادیر و اتصال را بررسی کنید."
    : !rate || Number(rate) === 0
      ? "نرخ معتبر هر گرم طلای ۱۸ عیار را وارد کنید."
      : !canPrice
        ? "وزن و مقادیر هر قطعه را کامل کنید."
        : "در حال محاسبه…"
  return (
    <>
      <div className="flex items-center justify-between gap-1 border-b p-4 pe-16">
        <DialogTitle className="text-base">
          {history ? "استعلام‌های اخیر" : "استعلام سریع"}
        </DialogTitle>
        <Button
          variant="ghost"
          className="px-2 text-xs"
          onClick={() => (saved ? view(undefined) : browse(!history))}
        >
          {history ? (
            "بازگشت"
          ) : (
            <>
              <History />
              استعلام‌های اخیر
            </>
          )}
        </Button>
      </div>
      {history ? (
        <>
          {saved ? (
            <>
              <div className="grid gap-3 overflow-y-auto p-4">
                <strong>
                  {modes[saved.inputs.mode]} · {dateLabel(saved.created)}
                </strong>
                <p>نرخ ثبت‌شده {toman(saved.inputs.rate)}</p>
                <Breakdown input={saved.inputs} quote={saved} />
              </div>
              <Result quote={saved} reuse={() => reuse(saved)} />
            </>
          ) : (
            <div className="grid gap-2 overflow-y-auto p-4">
              {recent.isError ? (
                <Button onClick={() => recent.refetch()}>تلاش دوباره</Button>
              ) : recent.isPending ? (
                "در حال دریافت…"
              ) : !recent.data.length ? (
                "با کپی یا اشتراک‌گذاری، ۲۰ استعلام آخر اینجا ذخیره می‌شوند."
              ) : (
                recent.data.map((row) => (
                  <button
                    type="button"
                    key={row.created}
                    className="grid gap-1 rounded-xl border p-3 text-start text-sm hover:bg-muted"
                    onClick={() => view(row)}
                  >
                    <span>
                      {modes[row.inputs.mode]} · {dateLabel(row.created)}
                    </span>
                    <strong>
                      {directions[row.direction]} · {toman(row.total)}
                    </strong>
                    <span className="text-muted-foreground">
                      نرخ {toman(row.inputs.rate)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid min-h-0 grid-cols-1 gap-3 overflow-y-auto overscroll-contain p-4">
            <div className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
              {(Object.keys(modes) as (keyof typeof modes)[]).map((m) => (
                <Button
                  key={m}
                  variant={mode === m ? "outline" : "ghost"}
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                >
                  {modes[m]}
                </Button>
              ))}
            </div>
            <div className="grid gap-1">
              <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                <Field
                  group
                  label="نرخ هر گرم طلای ۱۸ عیار (تومان)"
                  value={rate}
                  onChange={setManual}
                />
                <Button
                  variant="outline"
                  aria-label="به‌روزرسانی نرخ"
                  disabled={market.isFetching}
                  onClick={async () => {
                    const res = await market.refetch()
                    tick(Date.now())
                    if (
                      res.data?.rate &&
                      !res.isError &&
                      Date.now() - Date.parse(res.data.updated) <= 900000
                    )
                      setManual(undefined)
                  }}
                >
                  <RefreshCw
                    className={market.isFetching ? "animate-spin" : ""}
                  />
                </Button>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                {manual !== undefined && "ورود دستی · "}
                {market.isFetching
                  ? "دریافت نرخ…"
                  : market.isError || !live
                    ? "نرخ زنده در دسترس نیست"
                    : stale
                      ? "نرخ قدیمی است، دستی وارد کنید"
                      : "نرخ بازار"}
                {live && " · " + dateLabel(live.updated)}
              </p>
              {previous && (
                <p className="text-sm">
                  نرخ قبلی {toman(previous)} · محاسبه با نرخ بالا
                </p>
              )}
            </div>
            {(["buy", "sell"] as const).map(
              (side) =>
                input[side].length > 0 && (
                  <section key={side} className="grid min-w-0 gap-2">
                    {mode === "exchange" && (
                      <h3 className="font-semibold">
                        {side === "buy"
                          ? "طلای دریافتی از مشتری"
                          : "طلای تحویلی به مشتری"}
                      </h3>
                    )}
                    {items[side].map((item, i) => (
                      <Item
                        key={keys[side][i]}
                        id={id}
                        prefs={prefs}
                        item={item}
                        note={
                          keys[side][i] === "initial"
                            ? productNote(product)
                            : undefined
                        }
                        number={i + 1}
                        buy={side === "buy"}
                        line={q?.[side][i]}
                        update={(next) =>
                          setItems({
                            ...items,
                            [side]: items[side].map((r, j) =>
                              i === j ? next : r,
                            ),
                          })
                        }
                        remove={
                          items[side].length > 1
                            ? () => {
                                setItems({
                                  ...items,
                                  [side]: items[side].filter((_, j) => j !== i),
                                })
                                setKeys({
                                  ...keys,
                                  [side]: keys[side].filter((_, j) => j !== i),
                                })
                              }
                            : undefined
                        }
                      />
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setItems({
                            ...items,
                            [side]: [...items[side], newItem(prefs)],
                          })
                          setKeys({
                            ...keys,
                            [side]: [...keys[side], crypto.randomUUID()],
                          })
                        }}
                      >
                        <Plus />
                        افزودن قطعه
                      </Button>
                    </div>
                  </section>
                ),
            )}
            <Breakdown input={input} quote={q} />
          </div>
          <Result
            quote={q}
            mode={mode}
            status={status}
            save={(entry) => save.mutate(entry.inputs)}
          />
        </>
      )}
    </>
  )
}
