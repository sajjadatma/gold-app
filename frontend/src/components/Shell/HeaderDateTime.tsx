import { useEffect, useState } from "react"

import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

/**
 * Compact localized date/time for the desktop toolbar. Follows the interface
 * language, selected calendar and Persian/Latin digit rules; ticks every 30s.
 */
export function HeaderDateTime({
  now: fixedNow,
  className,
}: {
  now?: Date
  className?: string
}) {
  const { formatDate } = useI18n()
  const [now, setNow] = useState(() => fixedNow ?? new Date())

  useEffect(() => {
    if (fixedNow) return
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [fixedNow])

  const date = formatDate(now, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Tehran",
  })
  const time = formatDate(now, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Tehran",
  })

  return (
    <div
      data-header-clock
      className={cn(
        "flex h-11 shrink-0 items-center gap-2.5 rounded-[14px] border border-border/70 bg-card/65 px-3.5 text-muted-foreground",
        className,
      )}
    >
      <MaterialSymbol name="schedule" size={18} className="text-primary" />
      <time
        dateTime={now.toISOString()}
        className="flex items-center gap-2 leading-none whitespace-nowrap"
      >
        <span className="text-xs font-medium">{date}</span>
        <span aria-hidden="true" className="h-3.5 w-px bg-border" />
        <span className="text-sm font-bold text-foreground tabular-nums">
          {time}
        </span>
      </time>
    </div>
  )
}

export default HeaderDateTime
