import { useQuery } from "@tanstack/react-query"

import { GenerationsService } from "@/client"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

const DAY_MS = 24 * 60 * 60 * 1000
const DAYS = 7

function lastNDays(n: number): { start: number; end: number; key: string }[] {
  const now = Date.now()
  const today = new Date(now).setHours(0, 0, 0, 0)
  return Array.from({ length: n }, (_, i) => {
    const start = today - (n - 1 - i) * DAY_MS
    const end = start + DAY_MS
    const key = new Date(start).toLocaleDateString("en", { weekday: "short" })
    return { start, end, key }
  })
}

/**
 * Atelier generations-per-day bar chart — token-styled bars, no chart lib.
 * Bars grow once on load; respects reduced motion via CSS.
 */
export function GenerationsChart() {
  const { brand } = useBrand()
  const { t } = useI18n()

  const { data } = useQuery({
    queryKey: ["dashboard-generations", brand?.id],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const days = lastNDays(DAYS)
  const counts = days.map(
    ({ start, end }) =>
      (data?.data ?? []).filter((g) => {
        const ts = new Date(g.created_at).getTime()
        return ts >= start && ts < end
      }).length,
  )
  const max = Math.max(...counts, 1)

  return (
    <div className="anim anim-d4 rounded-[14px] border border-border bg-card p-5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {t("Generations per day")}
      </p>
      <div
        role="img"
        aria-label={t("Generations per day")}
        className="mt-4 flex h-24 items-end gap-3"
      >
        {counts.map((count, i) => {
          const h = Math.round((count / max) * 100)
          return (
            <div
              key={days[i].key}
              className="flex h-full flex-1 items-end rounded-t-md bg-primary/10"
              style={{ minWidth: 0 }}
            >
              <div
                className={cn(
                  "anim-draw w-full rounded-t-md",
                  i === DAYS - 1
                    ? "bg-primary"
                    : count > 0
                      ? "bg-primary/60"
                      : "bg-transparent",
                )}
                style={{
                  height: `${Math.max(h, count > 0 ? 8 : 0)}%`,
                  animationDelay: `${0.15 + i * 0.08}s`,
                }}
              />
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex gap-3 text-[11px] text-muted-foreground">
        {days.map(({ key }) => (
          <span key={key} className="flex-1">
            {key}
          </span>
        ))}
      </div>
    </div>
  )
}

export default GenerationsChart
