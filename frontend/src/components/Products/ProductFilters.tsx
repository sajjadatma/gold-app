import { useEffect, useState } from "react"

import type { ProductCategory } from "@/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useI18n } from "@/i18n"

export type CatalogSort =
  "newest" | "oldest" | "name_asc" | "name_desc" | "price_asc" | "price_desc"

export type CatalogStatus = "active" | "archived" | "all"

export type CatalogReadinessFilter =
  "missing_image" | "ready" | "processing" | "review_required" | "approved"

export const CATALOG_CATEGORIES = [
  "ring",
  "necklace",
  "bracelet",
  "earrings",
  "set",
  "pendant",
  "other",
] as const

export const SORT_OPTIONS: { value: CatalogSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "price_asc", label: "Price low to high" },
  { value: "price_desc", label: "Price high to low" },
]

export type CatalogFilterValues = {
  q: string
  category?: ProductCategory
  status: CatalogStatus
  readiness?: CatalogReadinessFilter
  sort: CatalogSort
}

export function ProductFilters({
  values,
  onChange,
  onClear,
  resultCount,
}: {
  values: CatalogFilterValues
  onChange: (next: Partial<CatalogFilterValues>) => void
  onClear: () => void
  resultCount: number | undefined
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState(values.q)

  // Debounced search: push to URL ~300ms after typing stops, resetting page.
  useEffect(() => {
    if (query === values.q) return
    const timer = window.setTimeout(() => {
      onChange({ q: query })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [query, values.q, onChange])

  const selectTriggerClass = "h-11 w-auto min-w-[10rem] max-w-56"
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("Search by name or SKU")}
          aria-label={t("Search by name or SKU")}
          className="h-11 w-full sm:max-w-xs"
        />
        <Select
          value={values.category ?? "all-categories"}
          onValueChange={(value) =>
            onChange({
              category:
                value === "all-categories"
                  ? undefined
                  : (value as ProductCategory),
            })
          }
        >
          <SelectTrigger
            aria-label={t("All categories")}
            className={selectTriggerClass}
          >
            <SelectValue placeholder={t("All categories")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all-categories">
              {t("All categories")}
            </SelectItem>
            {CATALOG_CATEGORIES.map((category) => (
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
        <Select
          value={values.status}
          onValueChange={(value) =>
            onChange({ status: value as CatalogStatus })
          }
        >
          <SelectTrigger aria-label={t("All")} className={selectTriggerClass}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">{t("active")}</SelectItem>
            <SelectItem value="archived">{t("archived")}</SelectItem>
            <SelectItem value="all">{t("All")}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={values.readiness ?? "all-readiness"}
          onValueChange={(value) =>
            onChange({
              readiness:
                value === "all-readiness"
                  ? undefined
                  : (value as CatalogReadinessFilter),
            })
          }
        >
          <SelectTrigger
            aria-label={t("Readiness")}
            className={selectTriggerClass}
          >
            <SelectValue placeholder={t("All")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all-readiness">{t("All")}</SelectItem>
            <SelectItem value="missing_image">{t("Without image")}</SelectItem>
            <SelectItem value="ready">{t("Ready to generate")}</SelectItem>
            <SelectItem value="processing">{t("Generating")}</SelectItem>
            <SelectItem value="review_required">{t("Needs review")}</SelectItem>
            <SelectItem value="approved">{t("Approved")}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={values.sort}
          onValueChange={(value) => onChange({ sort: value as CatalogSort })}
        >
          <SelectTrigger aria-label={t("Sort")} className={selectTriggerClass}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {resultCount === undefined
            ? null
            : t(
                resultCount === 1
                  ? "{count} piece in the catalog"
                  : "{count} pieces in the catalog",
                { count: resultCount },
              )}
        </p>
        {query ||
        values.category ||
        values.readiness ||
        values.status !== "active" ? (
          <Button variant="ghost" size="sm" onClick={onClear}>
            {t("Clear filters")}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
