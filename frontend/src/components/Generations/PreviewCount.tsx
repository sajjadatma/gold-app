import { useI18n } from "@/i18n"

export function PreviewCount({
  count,
  limit,
  onChange,
  disabled = false,
}: {
  count: number
  limit: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  const { formatNumber, t } = useI18n()
  return (
    <div className="pt-4">
      <label className="flex w-full flex-wrap items-center justify-between gap-3 text-sm font-medium">
        {t("Preview count")}
        <select
          className="h-11 min-w-20 rounded-lg border bg-background px-3"
          value={count}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          {Array.from({ length: limit }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {formatNumber(i + 1)}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
