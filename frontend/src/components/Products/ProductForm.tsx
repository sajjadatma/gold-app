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
    <div className="grid min-w-0 content-start gap-2">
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
      <div className="grid min-w-0 content-start gap-2">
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
      <div className="grid min-w-0 content-start gap-2">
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
      <div className="col-span-full grid min-w-0 gap-4 border-t pt-4 sm:grid-cols-2">
        <p className="col-span-full text-sm font-semibold">
          {t("Weight and pricing (optional)")}
        </p>
        <div className="grid min-w-0 content-start gap-2">
          <Label htmlFor={`${idPrefix}-weight`}>{t("Weight (grams)")}</Label>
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
        <div className="grid min-w-0 content-start gap-2">
          <Label htmlFor={`${idPrefix}-price`}>{t("Final price")}</Label>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(5rem,auto)] items-start gap-2">
            <PriceInput
              currency={values.price_currency}
              label={`${t("Final price")} ${t(values.price_currency)}`}
              id={`${idPrefix}-price`}
              value={values.price_amount}
              onChange={(raw) => onChange({ price_amount: raw })}
            />
            <div className="min-w-0">
              <Label className="sr-only" htmlFor={`${idPrefix}-currency`}>
                {t("Currency")}
              </Label>
              <Select
                value={values.price_currency}
                onValueChange={(value) => onChange({ price_currency: value })}
              >
                <SelectTrigger
                  className="gap-1 px-2"
                  id={`${idPrefix}-currency`}
                >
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
          </div>
        </div>
        {(["manufacturing_fee", "tax"] as const).map((field) => {
          const isFee = field === "manufacturing_fee"
          const amount = isFee
            ? values.manufacturing_fee_amount
            : values.tax_amount
          const mode = isFee ? values.manufacturing_fee_type : values.tax_type
          return (
            <div key={field} className="grid min-w-0 content-start gap-2">
              <Label htmlFor={`${idPrefix}-${field}`}>
                {t(isFee ? "Manufacturing fee" : "Tax")}
              </Label>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-2">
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
      <details
        className="col-span-full min-w-0 scroll-mt-2 border-t pt-2"
        onToggle={(event) => {
          const details = event.currentTarget
          if (!details.open || !details.closest('[role="dialog"]')) return

          // The disclosure and chevron use the same duration. The scroll
          // range is only available once the panel has expanded.
          const summary = details.querySelector("summary")
          const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches
          const reveal = () => {
            if (details.open && details.isConnected) {
              details.scrollIntoView({
                block: "start",
                behavior: reduced ? "instant" : "smooth",
              })
            }
          }
          const transitions = summary?.getAnimations?.({ subtree: true }) ?? []
          if (reduced || transitions.length === 0) {
            reveal()
            return
          }
          void Promise.all(transitions.map((item) => item.finished)).then(
            reveal,
            () => {}, // A second toggle interrupted the opening.
          )
        }}
      >
        <summary className="flex select-none items-center gap-2 rounded-lg py-2 pe-9 text-sm font-semibold hover:text-primary after:end-2">
          {t("More details")}
        </summary>
        <div className="grid gap-4 pt-3 sm:grid-cols-2">
          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor={`${idPrefix}-sku`}>{t("SKU (optional)")}</Label>
            <Input
              id={`${idPrefix}-sku`}
              dir={values.sku ? "ltr" : undefined}
              maxLength={128}
              value={values.sku}
              placeholder={t("Auto-generated if empty")}
              onChange={(event) => onChange({ sku: event.target.value })}
            />
          </div>
          {text("metal_purity", t("Metal purity / karat"), t("e.g. 18K"))}
          {text("metal_type", t("Metal type"), t("e.g. 18k gold"))}
          {text("metal_color", t("Metal color"), t("e.g. yellow gold"))}
          {text("stone_type", t("Stone type"), t("e.g. diamond"))}
          {text("size", t("Size"), t("e.g. ring size 54"))}
          <div className="grid gap-2 col-span-full">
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
            <div className="grid gap-2 col-span-full">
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
