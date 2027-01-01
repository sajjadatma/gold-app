import { useId, useState } from "react"
import type { PricingItem } from "@/client"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toPersianDigits } from "@/lib/persianNumber"
import { amountOK, fa, karats, numeric, percentOK, purityOK } from "./values"

export function Field({
  label,
  value,
  onChange,
  check = amountOK,
  group = false,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  check?: (v: string) => boolean
  group?: boolean
}) {
  const id = useId()
  const [editing, setEditing] = useState(false)
  const invalid = !check(value) && (!!value || !editing)
  return (
    <label htmlFor={id} className="grid min-w-0 content-start gap-1 text-sm">
      {label}
      <Input
        id={id}
        aria-label={label}
        className="h-11 min-w-0 tabular-nums"
        dir="ltr"
        inputMode={check === purityOK ? "numeric" : "decimal"}
        placeholder="۰"
        value={
          !editing && amountOK(value)
            ? group
              ? fa(value)
              : toPersianDigits(value).replace(".", "٫")
            : value
        }
        onChange={(e) => onChange(numeric(e.target.value))}
        onFocus={(e) => {
          setEditing(true)
          e.target.select()
        }}
        onBlur={() => setEditing(false)}
        aria-invalid={invalid && !!value}
        aria-describedby={invalid && value ? id + "-error" : undefined}
      />
      {invalid && value && (
        <span id={id + "-error"} className="text-xs text-destructive">
          {check === purityOK
            ? "۱ تا ۱۰۰۰"
            : check === percentOK
              ? "۰ تا ۱۰۰ درصد"
              : "عدد مثبت، تا ۳ رقم اعشار"}
        </span>
      )}
    </label>
  )
}

export function Choice({
  label,
  value,
  items,
  onChange,
}: {
  label: string
  value: string
  items: Record<string, string>
  onChange: (s: string) => void
}) {
  return (
    <div className="grid min-w-0 content-start gap-1 text-sm">
      {label}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(items).map(([key, text]) => (
            <SelectItem key={key} value={key}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

const options = Object.fromEntries(
  Object.entries(karats).map(([k, v]) => [v, fa(k) + " عیار · " + fa(v)]),
)
export function Purity({
  value,
  onChange,
  label = "عیار",
}: {
  value: string
  onChange: (v: string) => void
  label?: string
}) {
  const [custom, setCustom] = useState(!options[value])
  return (
    <div className="grid content-start gap-2">
      <Choice
        label={label}
        value={custom ? "other" : value}
        items={{ ...options, other: "دلخواه" }}
        onChange={(v) => {
          setCustom(v === "other")
          onChange(v === "other" ? "" : v)
        }}
      />
      {custom && (
        <Field
          label="خلوص از ۱۰۰۰"
          check={purityOK}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  )
}

type Terms = Pick<
  PricingItem,
  "fee" | "fee_type" | "profit" | "tax" | "deduction" | "deduction_type"
>
export function Charges({
  item,
  buy,
  change,
}: {
  item: Terms
  buy: boolean
  change: (v: Partial<Terms>) => void
}) {
  const key = buy ? "deduction" : "fee"
  const type = buy ? item.deduction_type : item.fee_type
  const name = buy ? "کسورات" : "اجرت"
  return (
    <>
      <Choice
        label={"نوع " + name}
        value={type}
        items={{
          percentage: "درصدی",
          fixed: "مبلغ ثابت",
          ...(!buy ? { per_gram: "گرمی" } : {}),
        }}
        onChange={(v) => change({ [key + "_type"]: v, [key]: "0" })}
      />
      <Field
        group
        label={
          name +
          (type === "percentage"
            ? " (٪)"
            : type === "fixed"
              ? " (تومان)"
              : " هر گرم (تومان)")
        }
        value={item[key]}
        onChange={(v) => change({ [key]: v })}
        check={type === "percentage" ? percentOK : amountOK}
      />
      {!buy && (
        <>
          <Field
            label="سود فروشنده (٪)"
            value={item.profit}
            onChange={(profit) => change({ profit })}
            check={percentOK}
          />
          <Field
            label="مالیات (٪)"
            value={item.tax}
            onChange={(tax) => change({ tax })}
            check={percentOK}
          />
        </>
      )}
    </>
  )
}
