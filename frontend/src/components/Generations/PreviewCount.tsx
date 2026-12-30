import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
      <div className="flex w-full flex-wrap items-center justify-between gap-3 text-sm font-medium">
        <span id="preview-count-label">{t("Preview count")}</span>
        <Select
          value={String(count)}
          disabled={disabled}
          onValueChange={(value) => onChange(Number(value))}
        >
          <SelectTrigger aria-labelledby="preview-count-label" className="w-24"><SelectValue /></SelectTrigger>
          <SelectContent>
          {Array.from({ length: limit }, (_, i) => (
            <SelectItem key={i + 1} value={String(i + 1)}>
              {formatNumber(i + 1)}
            </SelectItem>
          ))}
        </SelectContent>
        </Select>
      </div>
    </div>
  )
}
