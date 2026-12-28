import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n"
import { formatNumber, toLatinDigits } from "@/lib/persianNumber"

type PriceInputProps = {
  id: string
  /** The raw amount as a plain Latin digit string ("" for empty). */
  value: string
  onChange: (raw: string) => void
  currency?: string
  label?: string
}

/**
 * Numeric price field that accepts Persian (۱۲۳), Arabic (١٢٣) and Latin
 * digits, stores plain Latin digits (the API contract), and shows a live
 * grouped preview with the selected currency. No automatic Rial↔Toman conversion.
 */
export function PriceInput({ id, value, onChange, label, currency = "IRT" }: PriceInputProps) {
  const { t, language, digits } = useI18n()

  const handleChange = (next: string) => {
    // Strip separators, decimals and any non-digit text; fold all digit
    // systems to Latin. Prices are whole amounts.
    onChange(toLatinDigits(next).replace(/[^0-9]/g, ""))
  }

  const amount = Number(value)
  const preview =
    value && Number.isFinite(amount)
      ? formatNumber(amount, digits === "latin" || language === "en" ? "latin" : "persian")
      : null

  return (
    <div className="space-y-1">
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        aria-label={label ?? t("Price")}
        placeholder={t("Price")}
        onChange={(event) => handleChange(event.target.value)}
      />
      {preview ? (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {preview} {currency === "IRT" ? t("Toman") : currency}
        </p>
      ) : null}
    </div>
  )
}
