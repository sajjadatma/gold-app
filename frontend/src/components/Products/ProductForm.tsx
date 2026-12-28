import { ChevronDown } from "lucide-react"

import type { ProductCategory } from "@/client"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PriceInput } from "@/components/ui/price-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useI18n } from "@/i18n"
import { toLatinDigits } from "@/lib/persianNumber"

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "ring",
  "necklace",
  "bracelet",
  "earrings",
  "set",
  "pendant",
  "other",
]

export const PRODUCT_CURRENCIES = ["IRT", "USD", "EUR", "AED"]

export type ProductFormValues = {
  name: string
  category: ProductCategory
  sku: string
  metal_type: string
  metal_purity: string
  metal_color: string
  stone_type: string
  size: string
  weight_grams: string
  manufacturing_fee_type: "percentage" | "fixed" | "per_gram"
  manufacturing_fee_amount: string
  tax_type: "percentage" | "fixed"
  tax_amount: string
  price_amount: string
  price_currency: string
  description: string
  integrity_notes: string
}

export const emptyProductForm: ProductFormValues = {
  name: "",
  category: "ring",
  sku: "",
  metal_type: "",
  metal_purity: "",
  metal_color: "",
  stone_type: "",
  size: "",
  weight_grams: "",
  manufacturing_fee_type: "percentage",
  manufacturing_fee_amount: "",
  tax_type: "percentage",
  tax_amount: "",
  price_amount: "",
  price_currency: "IRT",
  description: "",
  integrity_notes: "",
}

type TextFieldKey = Exclude<
  keyof ProductFormValues,
  | "category"
  | "price_currency"
  | "price_amount"
  | "manufacturing_fee_type"
  | "tax_type"
>

/**
 * Shared product form fields for creation and editing. Controlled component:
 * values and change handler come from the page. Name/category are required
 * and always visible; optional pricing fields form their own labeled group
 * and every remaining field lives inside a collapsed section (progressive
 * disclosure).
 */
export function ProductFormFields({
  values,
  onChange,
  idPrefix = "product",
  showIntegrityNotes = false,
  nameError,
  autoFocusName = false,
}: {
  values: ProductFormValues
  onChange: (next: Partial<ProductFormValues>) => void
  idPrefix?: string
  showIntegrityNotes?: boolean
  nameError?: string
  autoFocusName?: boolean
}) {
  const { t } = useI18n()

  const text = (key: TextFieldKey, label: string, placeholder = "") => (
    <div className="grid gap-2">
      <Label htmlFor={`${idPrefix}-${key}`}>{label}</Label>
      <Input
        id={`${idPrefix}-${key}`}
        value={values[key]}
        placeholder={placeholder}
        onChange={(event) => onChange({ [key]: event.target.value })}
      />
    </div>
  )

  // Required-field marker (UX04); the accessible name keeps the plain label
  // because the inputs carry the native `required` attribute.
  const requiredMark = (
    <span className="text-destructive" aria-hidden="true">
      *
    </span>
  )

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-name`}>
          {t("Name")} {requiredMark}
        </Label>
        <Input
          id={`${idPrefix}-name`}
          autoFocus={autoFocusName}
          maxLength={255}
          value={values.name}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder={t("e.g. Solitaire Ring")}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? `${idPrefix}-name-error` : undefined}
          required
        />
        {nameError ? (
          <p id={`${idPrefix}-name-error`} className="text-sm text-destructive">
            {nameError}
          </p>
        ) : null}
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-category`}>
          {t("Category")} {requiredMark}
        </Label>
        <Select
          value={values.category}
          onValueChange={(value) =>
            onChange({ category: value as ProductCategory })
          }
        >
          <SelectTrigger id={`${idPrefix}-category`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRODUCT_CATEGORIES.map((category) => (
              <SelectItem
                key={category}
                value={category}
                className="capitalize"
              >
                {t(category)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 md:col-span-2 sm:grid-cols-2">
        <p className="col-span-full text-sm font-semibold">
          {t("Weight and pricing (optional)")}
        </p>
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-weight`}>
            {t("Weight (grams)")} ({t("Optional")})
          </Label>
          <Input
            id={`${idPrefix}-weight`}
            dir="ltr"
            inputMode="decimal"
            value={values.weight_grams}
            onChange={(e) =>
              onChange({
                weight_grams: toLatinDigits(e.target.value).replace("٫", "."),
              })
            }
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-price`}>
            {t("Final price")} · {t(values.price_currency)} ({t("Optional")})
          </Label>
          <PriceInput
            currency={values.price_currency}
            label={`${t("Final price")} ${t(values.price_currency)}`}
            id={`${idPrefix}-price`}
            value={values.price_amount}
            onChange={(raw) => onChange({ price_amount: raw })}
          />
        </div>
        {(["manufacturing_fee", "tax"] as const).map((field) => {
          const isFee = field === "manufacturing_fee"
          const amount = isFee
            ? values.manufacturing_fee_amount
            : values.tax_amount
          const mode = isFee ? values.manufacturing_fee_type : values.tax_type
          return (
            <div key={field} className="grid gap-2">
              <Label htmlFor={`${idPrefix}-${field}`}>
                {t(isFee ? "Manufacturing fee" : "Tax")} ({t("Optional")})
              </Label>
              <div className="grid min-w-0 gap-2 lg:grid-cols-2">
                <Input
                  id={`${idPrefix}-${field}`}
                  dir="ltr"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) =>
                    onChange(
                      isFee
                        ? {
                            manufacturing_fee_amount: toLatinDigits(
                              e.target.value,
                            ).replace("٫", "."),
                          }
                        : {
                            tax_amount: toLatinDigits(e.target.value).replace(
                              "٫",
                              ".",
                            ),
                          },
                    )
                  }
                />
                <Select
                  value={mode}
                  onValueChange={(v) =>
                    onChange(
                      isFee
                        ? {
                            manufacturing_fee_type:
                              v as ProductFormValues["manufacturing_fee_type"],
                          }
                        : { tax_type: v as ProductFormValues["tax_type"] },
                    )
                  }
                >
                  <SelectTrigger
                    aria-label={t(
                      isFee ? "Manufacturing fee mode" : "Tax mode",
                    )}
                    className="max-w-full min-w-0"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">
                      {t("Percentage")}
                    </SelectItem>
                    <SelectItem value="fixed">{t("Fixed amount")}</SelectItem>
                    {isFee && (
                      <SelectItem value="per_gram">
                        {t("Amount per gram")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )
        })}
      </div>
      <details className="group min-w-0 rounded-xl border border-border md:col-span-2">
        <summary className="flex min-h-11 cursor-pointer select-none items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm font-medium list-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          {t("More details")}
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180"
          />
        </summary>
        <div className="grid gap-4 px-4 pb-4 pt-1 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={`${idPrefix}-sku`}>{t("SKU (optional)")}</Label>
            <Input
              id={`${idPrefix}-sku`}
              dir="ltr"
              className="font-mono"
              maxLength={128}
              value={values.sku}
              placeholder={t("Assigned automatically when left empty")}
              onChange={(event) => onChange({ sku: event.target.value })}
            />
          </div>
          {text("metal_purity", t("Metal purity / karat"), t("e.g. 18K"))}
          {text("metal_type", t("Metal type"), t("e.g. 18k gold"))}
          {text("metal_color", t("Metal color"), t("e.g. yellow gold"))}
          {text("stone_type", t("Stone type"), t("e.g. diamond"))}
          {text("size", t("Size"), t("e.g. ring size 54"))}
          <div className="grid gap-2">
            <Label htmlFor={`${idPrefix}-currency`}>{t("Currency")}</Label>
            <Select
              value={values.price_currency}
              onValueChange={(value) => onChange({ price_currency: value })}
            >
              <SelectTrigger id={`${idPrefix}-currency`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_CURRENCIES.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {t(currency)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2 md:col-span-2">
            <Label htmlFor={`${idPrefix}-description`}>
              {t("Description")}
            </Label>
            <Textarea
              id={`${idPrefix}-description`}
              rows={3}
              value={values.description}
              onChange={(event) =>
                onChange({ description: event.target.value })
              }
            />
          </div>
          {showIntegrityNotes ? (
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor={`${idPrefix}-integrity-notes`}>
                {t("Integrity notes")}
              </Label>
              <Textarea
                id={`${idPrefix}-integrity-notes`}
                rows={3}
                value={values.integrity_notes}
                onChange={(event) =>
                  onChange({ integrity_notes: event.target.value })
                }
              />
            </div>
          ) : null}
        </div>
      </details>
    </>
  )
}
