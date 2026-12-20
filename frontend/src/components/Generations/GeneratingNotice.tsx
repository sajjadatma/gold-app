import { Clock3, Loader2 } from "lucide-react"
import { useEffect, useState } from "react"

import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

/** mm:ss elapsed, localized to the interface digits (Persian or Latin). */
function formatElapsed(
  seconds: number,
  formatNumber: (value: number) => string,
): string {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  const padded = String(rest)
    .padStart(2, "0")
    .split("")
    .map((digit) => formatNumber(Number(digit)))
    .join("")
  return `${formatNumber(minutes)}:${padded}`
}

type GeneratingNoticeProps = {
  /** Main status text (default: "Generating image"). */
  label?: string
  /** One line explaining the wait (default: timing + automatic result). */
  description?: string
  /** `panel` is a centered card for overlays/frames; `inline` is a compact
   * one-line status for next to a button. */
  variant?: "panel" | "inline"
  className?: string
}

/**
 * Restrained generating status for slow image operations (35–120 s with the
 * local model): explains the wait, ticks an elapsed timer, and announces the
 * state once via a polite live region. The ticking clock itself is hidden
 * from screen readers so it is not re-announced every second.
 */
export function GeneratingNotice({
  label,
  description,
  variant = "panel",
  className,
}: GeneratingNoticeProps) {
  const { t, formatNumber } = useI18n()
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(
      () => setSeconds((value) => value + 1),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [])

  const elapsed = formatElapsed(seconds, formatNumber)
  const title = label ?? t("Generating image")
  const explain =
    description ??
    t("This usually takes 1–2 minutes. The result appears here automatically.")

  if (variant === "inline") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground",
          className,
        )}
      >
        <Loader2
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin text-[var(--gold)] motion-reduce:animate-none"
        />
        <span className="font-medium text-foreground">{title}</span>
        {description ? <span>{description}</span> : null}
        <span
          data-elapsed
          aria-hidden="true"
          className="inline-flex items-center gap-1 tabular-nums"
        >
          <Clock3 className="size-3.5" />
          {elapsed}
        </span>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "mx-auto flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl border border-border bg-card/90 p-5 text-center shadow-sm",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-full bg-[var(--gold)]/15 text-[var(--gold)]"
      >
        <Loader2 className="size-5 animate-spin motion-reduce:animate-none" />
      </span>
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{explain}</p>
      </div>
      <div
        aria-hidden="true"
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className="generating-bar h-full w-2/5 rounded-full bg-[var(--gold)]" />
      </div>
      <p
        data-elapsed
        aria-hidden="true"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums"
      >
        <Clock3 className="size-3.5" />
        {t("Elapsed")}: {elapsed}
      </p>
    </div>
  )
}
