import type {
  GoldQuote,
  PricingItem,
  PricingPreferences,
  ProductPublic,
  QuoteInput,
} from "@/client"
import { toLatinDigits, toPersianDigits } from "@/lib/persianNumber"

export const modes = { sell: "فروش", buy: "خرید", exchange: "تعویض" }
export const directions = {
  customer: "پرداخت توسط مشتری",
  store: "پرداخت به مشتری",
  settled: "تسویه کامل",
}
export const karats: Record<string, string> = {
  "14": "585",
  "18": "750",
  "21": "875",
  "22": "916",
  "24": "999",
}
export function numeric(raw: string) {
  const s = toLatinDigits(raw.trim()).replace("٫", ".")
  return (/^\d{1,3}([,٬]\d{3})+(\.\d*)?$/.test(s) ? s.replace(/[,٬]/g, "") : s)
    .replace(/^0+(?=\d)/, "")
    .replace(/^\./, "0.")
}
export function fa(s: string | number) {
  const [whole, part] = String(s).split(".")
  return toPersianDigits(
    whole.replace(/\B(?=(\d{3})+(?!\d))/g, "٬") +
      (part === undefined ? "" : "٫" + part),
  )
}
export const toman = (s: string) => fa(s) + " تومان"
export const dateLabel = (s: string) =>
  new Date(s).toLocaleString("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  })
export const purityOK = (v: string) => /^([1-9]\d{0,2}|1000)$/.test(v)
export const amountOK = (v: string) => /^\d{1,15}(\.\d{1,3})?$/.test(v)
export const percentOK = (v: string) => amountOK(v) && Number(v) <= 100
export function termsOK(
  t: Pick<
    PricingItem,
    "profit" | "tax" | "fee" | "fee_type" | "deduction" | "deduction_type"
  >,
) {
  return (
    percentOK(t.profit) &&
    percentOK(t.tax) &&
    (t.fee_type === "percentage" ? percentOK : amountOK)(t.fee) &&
    (t.deduction_type === "percentage" ? percentOK : amountOK)(t.deduction)
  )
}
export function valid(data: QuoteInput) {
  return (
    amountOK(data.rate) &&
    Number(data.rate) > 0 &&
    [...data.buy, ...data.sell].every(
      (i) =>
        termsOK(i) &&
        purityOK(i.purity) &&
        purityOK(i.purchase) &&
        amountOK(i.discount) &&
        amountOK(i.gross) &&
        amountOK(i.accessory) &&
        milli(i.gross) > milli(i.accessory),
    )
  )
}
function milli(s: string) {
  const [w, d = ""] = s.split(".")
  return BigInt(w + d.padEnd(3, "0"))
}
export function productPurity(raw: string) {
  const s = toLatinDigits(raw)
    .toLowerCase()
    .replace(/\s|عیار|karat|k/g, "")
  return karats[s] ?? (purityOK(s) ? s : undefined)
}
export function policy(p: PricingPreferences, v: string) {
  return String(p.purchases[v] ?? v)
}
export function unsupportedFee(product?: ProductPublic) {
  return (
    !!product?.manufacturing_fee_type &&
    product.manufacturing_fee_type !== "percentage" &&
    !!product.price_currency &&
    !["IRT", "IRR"].includes(product.price_currency)
  )
}
export function newItem(
  p: PricingPreferences,
  product?: ProductPublic,
): PricingItem {
  const { minutes: _, purchases: __, ...terms } = p
  const purity = productPurity(product?.metal_purity ?? "") ?? p.purity
  const item: PricingItem = {
    ...terms,
    name: product?.name ?? "",
    gross:
      product?.weight_grams?.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") ??
      "",
    accessory: "0",
    discount: "0",
    purity,
    purchase: policy(p, purity),
  }
  if (
    product?.manufacturing_fee_type &&
    product.manufacturing_fee_amount != null &&
    !unsupportedFee(product)
  ) {
    const value = product.manufacturing_fee_amount
    item.fee_type = product.manufacturing_fee_type
    item.fee = value
    if (item.fee_type !== "percentage" && product.price_currency === "IRR") {
      const [whole, part = ""] = value.split(".")
      item.fee = (whole.slice(0, -1) || "0") + "." + whole.slice(-1) + part
    }
  }
  if (product?.tax_type === "percentage" && product.tax_amount != null)
    item.tax = product.tax_amount
  return item
}
export function message(q: GoldQuote) {
  const lines = [q.brand, modes[q.inputs.mode]]
  for (const side of ["buy", "sell"] as const) {
    q[side].forEach((l, i) => {
      const item = q.inputs[side][i]
      lines.push(
        modes[side] +
          " · " +
          (item.name || "طلا") +
          " · وزن خالص " +
          fa(l.net) +
          " گرم · عیار " +
          fa(item.purity) +
          " · " +
          toman(l.total),
      )
    })
  }
  lines.push(
    directions[q.direction] + " — " + toman(q.total),
    "نرخ هر گرم طلای ۱۸ عیار " + toman(q.inputs.rate),
    "زمان استعلام " + dateLabel(q.created),
    "اعتبار استعلام " + fa(q.inputs.minutes) + " دقیقه",
  )
  return lines.join("\n")
}
