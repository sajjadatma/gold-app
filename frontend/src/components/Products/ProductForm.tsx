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
  price_amount: "",
  price_currency: "IRT",
  description: "",
  integrity_notes: "",
}

type TextFieldKey = Exclude<
  keyof ProductFormValues,
  "category" | "price_currency" | "price_amount"
>

/**
 * Shared product form fields for creation and editing. Controlled component:
 * values and change handler come from the page. Name/category are required
 * and always visible; every other field lives inside a collapsed section
 * (progressive disclosure).
 */
export function ProductFormFields({
  values,
  onChange,
  idPrefix = "product",
  showIntegrityNotes = false,
  nameError,
}: {
  values: ProductFormValues
  onChange: (next: Partial<ProductFormValues>) => void
  idPrefix?: string
  showIntegrityNotes?: boolean
  nameError?: string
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

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-name`}>{t("Name")}</Label>
        <Input
          id={`${idPrefix}-name`}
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
        <Label htmlFor={`${idPrefix}-category`}>{t("Category")}</Label>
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
      <details className="min-w-0 md:col-span-2">
        <summary className="text-sm">{t("More details")}</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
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
          {text("weight_grams", t("Weight (grams)"), t("e.g. 3.125"))}
          {text("metal_purity", t("Metal purity / karat"), t("e.g. 18K"))}
          {text("metal_type", t("Metal type"), t("e.g. 18k gold"))}
          {text("metal_color", t("Metal color"), t("e.g. yellow gold"))}
          {text("stone_type", t("Stone type"), t("e.g. diamond"))}
          {text("size", t("Size"), t("e.g. ring size 54"))}
          <div className="grid gap-2">
            <Label htmlFor={`${idPrefix}-price`}>{t("Price")}</Label>
            <PriceInput
              id={`${idPrefix}-price`}
              value={values.price_amount}
              onChange={(raw) => onChange({ price_amount: raw })}
            />
          </div>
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
