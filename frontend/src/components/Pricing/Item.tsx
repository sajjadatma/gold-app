import { useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import {
  type Line,
  type PricingItem,
  type PricingPreferences,
  type ProductPublic,
  ProductsService,
} from "@/client"
import { ProductPickerDialog } from "@/components/Studio/ProductPickerDialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Charges, Field, Purity } from "./Fields"
import {
  amountOK,
  fa,
  newItem,
  policy,
  productPurity,
  purityOK,
  toman,
  unsupportedFee,
} from "./values"

export function productNote(p?: ProductPublic) {
  return [
    unsupportedFee(p)
      ? "واحد اجرت پشتیبانی نمی‌شود. اجرت فروشگاه را بررسی کنید."
      : "",
    p?.tax_type === "fixed"
      ? "مالیات ثابت در استعلام لحاظ نمی‌شود. درصد فروشگاه را بررسی کنید."
      : "",
    p?.metal_purity && !productPurity(p.metal_purity)
      ? "عیار محصول خوانده نشد. عیار پیش‌فرض را بررسی کنید."
      : "",
  ]
    .filter(Boolean)
    .join(" ")
}

export function Item({
  id,
  prefs,
  item,
  number,
  buy,
  line,
  update,
  remove,
  note,
}: {
  id: string
  prefs: PricingPreferences
  item: PricingItem
  number: number
  buy: boolean
  line?: Line
  update: (i: PricingItem) => void
  remove?: () => void
  note?: string
}) {
  const [pick, setPick] = useState(false)
  const [warning, warn] = useState(note)
  const [touched, touch] = useState<Partial<PricingItem>>({})
  function change(patch: Partial<PricingItem>) {
    touch({ ...touched, ...patch })
    update({ ...item, ...patch })
  }
  const select = useMutation({
    mutationFn: async (product_id: string) =>
      (
        await ProductsService.readProduct({
          path: { brand_id: id, product_id },
        })
      ).data,
    onSuccess: (p) => {
      const next = { ...newItem(prefs, p), ...touched }
      next.purchase = touched.purchase ?? policy(prefs, next.purity)
      update(next)
      warn(productNote(p))
    },
    onError: () => toast.error("دریافت محصول ممکن نشد."),
  })
  return (
    <details open className="rounded-2xl border bg-card px-3">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-sm font-semibold">
        <span className="truncate">{item.name || "قطعه " + fa(number)}</span>
        <span className="ms-auto min-w-0 break-words text-xs">
          {line && fa(line.net) + " گرم · " + toman(line.total)}
        </span>
      </summary>
      <fieldset disabled={select.isPending} className="grid min-w-0 gap-3 pb-2">
        <div className="flex items-center gap-2">
          <Input
            maxLength={255}
            className="min-w-0 h-11"
            aria-label="نام قطعه"
            placeholder="نام قطعه (اختیاری)"
            value={item.name}
            onChange={(e) => change({ name: e.target.value })}
          />
          <Button variant="outline" onClick={() => setPick(true)}>
            انتخاب محصول
          </Button>
        </div>
        {warning && <p className="text-sm text-muted-foreground">{warning}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Field
            label="وزن کل (گرم)"
            value={item.gross}
            onChange={(gross) => change({ gross })}
          />
          <Purity
            key={select.data?.id}
            label={buy ? "عیار واقعی" : "عیار"}
            value={item.purity}
            onChange={(purity) => {
              update({ ...item, purity, purchase: policy(prefs, purity) })
              touch({ ...touched, purity, purchase: undefined })
            }}
          />
          {buy && (
            <>
              <Field
                label="سنگ و متعلقات (گرم)"
                value={item.accessory}
                onChange={(accessory) => change({ accessory })}
              />
              <Field
                label="عیار مبنای خرید"
                value={item.purchase}
                check={purityOK}
                onChange={(purchase) => change({ purchase })}
              />
            </>
          )}
        </div>
        {amountOK(item.gross) &&
          amountOK(item.accessory) &&
          Number(item.gross) <= Number(item.accessory) && (
            <p role="alert" className="text-sm text-destructive">
              وزن کل باید از وزن متعلقات بیشتر باشد.
            </p>
          )}
        <details>
          <summary className="flex items-center cursor-pointer text-sm text-muted-foreground">
            {buy ? "کسورات" : "سنگ، اجرت، سود، مالیات و تخفیف"}
          </summary>
          <div className="grid grid-cols-2 gap-3 pb-3">
            {!buy && (
              <>
                <Field
                  label="سنگ و متعلقات (گرم)"
                  value={item.accessory}
                  onChange={(accessory) => change({ accessory })}
                />
                <Field
                  group
                  label="تخفیف (تومان)"
                  value={item.discount}
                  onChange={(discount) => change({ discount })}
                />
              </>
            )}
            <Charges item={item} change={change} buy={buy} />
          </div>
        </details>
        {remove && (
          <Button variant="ghost" className="text-destructive" onClick={remove}>
            حذف قطعه
          </Button>
        )}
      </fieldset>
      {pick && (
        <ProductPickerDialog
          open
          onOpenChange={setPick}
          onPick={(product) => select.mutate(product)}
        />
      )}
    </details>
  )
}
