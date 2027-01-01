import { Link } from "@tanstack/react-router"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { useI18n } from "@/i18n"

export function HeaderCredit({
  value,
  loading = false,
  kie = false,
}: {
  value?: number
  loading?: boolean
  kie?: boolean
}) {
  const { t, formatNumber } = useI18n()
  const label = kie ? "زر" : t("Available credits")
  const amount = loading
    ? "…"
    : value === undefined
      ? "—"
      : formatNumber(Math.floor(value))
  const unavailable = loading || value === undefined
  return (
    <Link
      to="/credits"
      title={label}
      className="apple-press flex h-11 min-w-0 max-w-full shrink-0 items-center gap-2 rounded-[14px] border border-border/70 bg-card/65 px-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
    >
      <MaterialSymbol name="token" size={18} className="text-primary" />
      <span
        className={
          kie
            ? "text-xs"
            : "sr-only whitespace-nowrap text-xs text-muted-foreground xl:not-sr-only"
        }
      >
        {label}
      </span>
      <span
        aria-hidden={unavailable}
        className="max-w-28 truncate font-semibold tabular-nums"
      >
        {amount}
      </span>
      {unavailable && (
        <span className="sr-only">
          {loading ? t("Loading...") : t("Balance unavailable")}
        </span>
      )}
    </Link>
  )
}
