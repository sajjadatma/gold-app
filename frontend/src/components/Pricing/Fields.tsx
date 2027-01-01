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

function displayNumber(value: string, group: boolean) {
  return group && /^\d{1,15}(\.\d*)?$/.test(value)
    ? fa(value)
    : toPersianDigits(value).replace(".", "٫")
}

export function Field({
  label,
  value,
  onChange,
  check = amountOK,
  group = check === amountOK,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  check?: (v: string) => boolean
  group?: boolean
}) {
  const id = useId()
  const invalid = !!value && !check(value)
  const display = displayNumber(value, group)
  function edit(event: React.ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget
    let caret = field.selectionStart ?? field.value.length
    const input = event.nativeEvent as InputEvent
    // Only discard grouping already supplied by this field. Validate pasted groups.
    const pasted =
      input.inputType === "insertFromPaste" ||
      input.inputType === "insertFromDrop" ||
      input.data?.includes("٬")
    // Mobile keyboards can remove a separator without dispatching keydown.
    if (
      input.inputType === "deleteContentBackward" &&
      caret > 0 &&
      display[caret] === "٬" &&
      display.length === field.value.length + 1
    ) {
      field.value = field.value.slice(0, caret - 1) + field.value.slice(caret)
      caret--
    }
    const raw = numeric(pasted ? field.value : field.value.replace(/٬/g, ""))
    const formatted = displayNumber(raw, group)
    // Count digits to the right, so inserting a separator never moves the caret past a digit.
    const tail = field.value.slice(caret).replace(/٬/g, "").length
    let pos = formatted.length
    for (let n = tail; n > 0 && pos > 0; ) {
      if (formatted[--pos] !== "٬") n--
    }
    field.value = formatted
    field.setSelectionRange(pos, pos)
    onChange(raw)
  }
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
        value={display}
        onChange={edit}
        onFocus={(e) => e.target.select()}
        onKeyDown={(event) => {
          const el = event.currentTarget
          const pos = el.selectionStart
          if (!group || pos == null || pos !== el.selectionEnd) return
          if (event.key === "Backspace" && display[pos - 1] === "٬")
            el.setSelectionRange(pos - 1, pos - 1)
          if (event.key === "Delete" && display[pos] === "٬")
            el.setSelectionRange(pos + 1, pos + 1)
        }}
        aria-invalid={invalid}
        aria-describedby={invalid && value ? id + "-error" : undefined}
      />
      {invalid && (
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
