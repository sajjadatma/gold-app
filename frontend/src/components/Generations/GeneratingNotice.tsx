import { Aperture, Clock3, Loader2 } from "lucide-react"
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
  startedAt?: string
  queued?: boolean
  progress?: number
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
  progress: reported,
  startedAt,
  queued,
  label,
  description,
  variant = "panel",
  className,
}: GeneratingNoticeProps) {
  const { t, formatNumber } = useI18n()
  const progress =
    reported && reported > 0 && reported <= 100 ? reported : undefined
  const [mounted] = useState(Date.now)
  const [now, setNow] = useState(Date.now)
  const start = (startedAt && Date.parse(startedAt)) || mounted
  const seconds = Math.max(0, Math.floor((now - start) / 1000))

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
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
        {progress && <bdi>{formatNumber(progress)}٪</bdi>}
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
        "mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card p-5 text-center text-card-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary"
      >
        <Aperture className="size-7 motion-safe:animate-[spin_8s_linear_infinite]" />
      </span>
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">
          {queued && seconds < 5
            ? `تا شروع تولید ${formatNumber(5 - seconds)} ثانیه مانده`
            : explain}
        </p>
      </div>
      {progress && (
        <bdi className="text-3xl font-semibold tabular-nums text-primary">
          {formatNumber(progress)}٪
        </bdi>
      )}
      <div
        dir="ltr"
        role="progressbar"
        aria-label={title}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        {progress ? (
          <div
            style={{ transform: `scaleX(${progress / 100})` }}
            className="h-full origin-right rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-500"
          />
        ) : (
          <div className="generating-bar h-full w-2/5 rounded-full bg-primary" />
        )}
      </div>
      <p
        data-elapsed
        aria-hidden="true"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums"
      >
        <Clock3 className="size-3.5" />
        {t("Elapsed")}: <bdi dir="ltr">{elapsed}</bdi>
      </p>
    </div>
  )
}
