import { Link } from "@tanstack/react-router"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { useI18n } from "@/i18n"

export function HeaderCredit({
  value,
  loading = false,
}: {
  value?: number
  loading?: boolean
}) {
  const { t, formatNumber } = useI18n()
  const amount = loading ? "…" : value === undefined ? "—" : formatNumber(value)
  const description = loading
    ? t("Loading...")
    : value === undefined
      ? t("Balance unavailable")
      : amount
  return (
    <Link
      to="/credits"
      aria-label={`${t("Available credits")} ${description}`}
      title={t("Available credits")}
      className="apple-press flex h-11 shrink-0 items-center gap-2 rounded-[14px] border border-border/70 bg-card/65 px-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
    >
      <MaterialSymbol name="token" size={18} className="text-primary" />
      <span className="hidden whitespace-nowrap text-xs text-muted-foreground xl:inline">
        {t("Available credits")}
      </span>
      <span className="font-semibold tabular-nums">{amount}</span>
    </Link>
  )
}
