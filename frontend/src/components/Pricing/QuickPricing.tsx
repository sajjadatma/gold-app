import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Calculator, History, Plus, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  BrandsService,
  type GoldQuote,
  type PricingPreferences,
  type ProductPublic,
  ProductsService,
  type QuoteInput,
} from "@/client"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { useBrand } from "@/hooks/useBrand"
import { Field } from "./Fields"
import { Item, productNote } from "./Item"
import { Breakdown, Result } from "./Result"
import { usePricing } from "./Settings"
import { dateLabel, directions, modes, newItem, toman, valid } from "./values"

export function QuickPricing({ product }: { product?: ProductPublic }) {
  return (
    <Button
      asChild
      variant="outline"
      className={
        product
          ? ""
          : "size-11 shrink-0 p-0 @[56rem]/chrome:w-auto @[56rem]/chrome:px-4 aria-[current]:bg-primary/15 aria-[current]:text-primary"
      }
    >
      <Link
        to="/pricing"
        search={{ product: product?.id }}
        aria-label="استعلام سریع"
        title="استعلام سریع"
      >
        <Calculator />
        <span className={product ? "" : "hidden @[56rem]/chrome:inline"}>
          استعلام سریع
        </span>
      </Link>
    </Button>
  )
}

export function PricingPage({ productId }: { productId?: string }) {
  const { brand, isLoading, openStudio } = useBrand()
  const start = useMutation({
    mutationFn: openStudio,
    onError: () => toast.error("باز کردن استعلام ممکن نشد."),
  })
  if (isLoading) return <p role="status">در حال دریافت…</p>
  if (!brand)
    return (
      <Button disabled={start.isPending} onClick={() => start.mutate()}>
        شروع استعلام سریع
      </Button>
    )
  return (
    <div
      dir="rtl"
      className="mx-auto max-w-6xl space-y-3 sm:space-y-5 [&_:is(input,button,summary)]:scroll-mt-72 [&_:is(input,button,summary)]:scroll-mb-28 @[50rem]:[&_:is(input,button,summary)]:scroll-mt-28"
    >
      <PricingBody
        key={brand.id + ":" + productId}
        id={brand.id}
        productId={productId}
      />
    </div>
  )
}

function PricingBody({ id, productId }: { id: string; productId?: string }) {
  const query = usePricing(id)
  const product = useQuery({
    queryKey: ["product", id, productId],
    enabled: !!productId,
    retry: false,
    queryFn: async () =>
      (
        await ProductsService.readProduct({
          path: { brand_id: id, product_id: productId! },
        })
      ).data,
  })
  if (productId && product.isError)
    return (
      <div className="space-y-3">
        <p role="alert">دریافت محصول ممکن نشد.</p>
        <Button asChild>
          <Link to="/pricing">استعلام بدون محصول</Link>
        </Button>
      </div>
    )
  if (!query.data || (productId && !product.data))
    return query.isError ? (
      <Button onClick={() => query.refetch()}>تلاش دوباره</Button>
    ) : (
      <p role="status">در حال دریافت اطلاعات استعلام…</p>
    )
  return <CalculatorBody id={id} prefs={query.data} product={product.data} />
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
      <PageHeader
        className="max-sm:flex-nowrap max-sm:gap-2"
        icon={Calculator}
        title={history ? "استعلام‌های اخیر" : "استعلام سریع طلا"}
        actions={
          <Button
            variant="outline"
            className={
              history ? "" : "max-sm:size-11 max-sm:shrink-0 max-sm:p-0"
            }
            title={history ? "بازگشت" : "استعلام‌های اخیر"}
            onClick={() => (saved ? view(undefined) : browse(!history))}
          >
            {history ? (
              "بازگشت"
            ) : (
              <>
                <History />
                <span className="max-sm:sr-only">استعلام‌های اخیر</span>
              </>
            )}
          </Button>
        }
      />
      {history ? (
        <>
          {saved ? (
            <div className="grid grid-cols-1 gap-4 @[50rem]:grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)] @[50rem]:gap-6">
              <div className="apple-card grid h-fit gap-3 rounded-[22px] bg-card p-5">
                <strong>
                  {modes[saved.inputs.mode]} · {dateLabel(saved.created)}
                </strong>
                <p>نرخ ثبت‌شده {toman(saved.inputs.rate)}</p>
                <Breakdown input={saved.inputs} quote={saved} />
              </div>
              <Result quote={saved} reuse={() => reuse(saved)} />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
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
                    className="grid gap-2 rounded-2xl border bg-card p-4 text-start text-sm hover:bg-muted"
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
        <div className="grid grid-cols-1 gap-4 @[50rem]:grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)] @[50rem]:gap-6">
          <div className="grid min-w-0 grid-cols-1 content-start gap-4">
            <section className="apple-card grid gap-3 rounded-[22px] bg-card p-3 sm:gap-4 sm:p-5">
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
            </section>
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
            <div className="rounded-2xl border bg-card px-4">
              <Breakdown input={input} quote={q} />
            </div>
          </div>
          <Result
            quote={q}
            mode={mode}
            status={status}
            save={(entry) => save.mutate(entry.inputs)}
          />
        </div>
      )}
    </>
  )
}
