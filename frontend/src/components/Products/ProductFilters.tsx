import { LayoutGrid, List, Search, SlidersHorizontal } from "lucide-react"
import { useEffect, useId, useState } from "react"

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
import { cn } from "@/lib/utils"

export type CatalogSort =
  "newest" | "oldest" | "name_asc" | "name_desc" | "price_asc" | "price_desc"
export type CatalogStatus = "active" | "archived" | "all" | "deleted"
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
  view = "grid",
  onViewChange,
}: {
  values: CatalogFilterValues
  onChange: (next: Partial<CatalogFilterValues>) => void
  onClear: () => void
  resultCount: number | undefined
  view?: "grid" | "list"
  onViewChange?: (view: "grid" | "list") => void
}) {
  const { t, formatNumber } = useI18n()
  const [query, setQuery] = useState(values.q)
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()
  const activeCount =
    Number(Boolean(values.category)) +
    Number(Boolean(values.readiness)) +
    Number(values.status !== "active")
  const hasFilters = Boolean(
    query ||
      values.category ||
      values.readiness ||
      values.status !== "active" ||
      values.sort !== "newest",
  )

  useEffect(() => {
    setQuery(values.q)
  }, [values.q])
  useEffect(() => {
    if (query === values.q) return
    const timer = window.setTimeout(() => onChange({ q: query }), 300)
    return () => window.clearTimeout(timer)
  }, [query, values.q, onChange])

  return (
    <section
      aria-label={t("Product filters")}
      className="rounded-[20px] border border-border/70 bg-card/60 p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 basis-full sm:max-w-xl sm:basis-0 sm:flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Search by name or SKU")}
            aria-label={t("Search by name or SKU")}
            className="h-11 w-full ps-10"
          />
        </div>
        <Button
          type="button"
          variant={expanded || activeCount ? "secondary" : "outline"}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal aria-hidden="true" /> {t("Filters")}
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
              {formatNumber(activeCount)}
            </span>
          )}
        </Button>
        <div className="order-last min-w-0 basis-full sm:order-none sm:w-48 sm:basis-auto">
          <Select
            value={values.sort}
            onValueChange={(value) => onChange({ sort: value as CatalogSort })}
          >
            <SelectTrigger aria-label={t("Sort")}>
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
        {onViewChange && (
          <fieldset
            aria-label={t("View options")}
            className="flex shrink-0 items-center rounded-full border border-border bg-card p-0.5"
          >
            {(
              [
                ["grid", LayoutGrid, "Grid view"],
                ["list", List, "List view"],
              ] as const
            ).map(([option, Icon, label]) => (
              <button
                key={option}
                type="button"
                aria-label={t(label)}
                aria-pressed={view === option}
                onClick={() => onViewChange(option)}
                className={cn(
                  "grid size-11 place-items-center rounded-full text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  view === option && "bg-secondary text-secondary-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            ))}
          </fieldset>
        )}
      </div>
      <div
        id={panelId}
        inert={!expanded}
        aria-hidden={!expanded}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-[var(--e-enter)] motion-reduce:transition-none",
          expanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-clip">
          <div className="mt-3 grid gap-3 border-t border-border/70 pt-4 sm:grid-cols-3">
            <div className="grid min-w-0 gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {t("Category")}
              </span>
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
                <SelectTrigger aria-label={t("Category")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all-categories">
                    {t("All categories")}
                  </SelectItem>
                  {CATALOG_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {t(category)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {t("Status")}
              </span>
              <Select
                value={values.status}
                onValueChange={(value) =>
                  onChange({ status: value as CatalogStatus })
                }
              >
                <SelectTrigger aria-label={t("Status")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t("active")}</SelectItem>
                  <SelectItem value="archived">{t("archived")}</SelectItem>
                  <SelectItem value="deleted">سطل زباله</SelectItem>
                  <SelectItem value="all">{t("All")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {t("Readiness")}
              </span>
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
                <SelectTrigger aria-label={t("Readiness")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all-readiness">{t("All")}</SelectItem>
                  <SelectItem value="missing_image">
                    {t("Without image")}
                  </SelectItem>
                  <SelectItem value="ready">
                    {t("Ready to generate")}
                  </SelectItem>
                  <SelectItem value="processing">{t("Generating")}</SelectItem>
                  <SelectItem value="review_required">
                    {t("Needs review")}
                  </SelectItem>
                  <SelectItem value="approved">{t("Approved")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {resultCount === undefined
            ? null
            : t(
                resultCount === 1
                  ? "{count} piece in the catalog"
                  : "{count} pieces in the catalog",
                { count: formatNumber(resultCount) },
              )}
        </p>
        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("")
              onClear()
            }}
          >
            {t("Clear filters")}
          </Button>
        )}
      </div>
    </section>
  )
}
