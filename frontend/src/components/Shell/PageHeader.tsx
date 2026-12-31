import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * One title per workspace. Actions wrap below the copy on narrow canvases.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div
      data-page-header
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-4",
        className,
      )}
    >
      <div className="min-w-0 flex-[1_1_17rem]">
        <h1 className="text-balance text-[clamp(1.625rem,4cqi,2.25rem)] leading-[1.35] font-extrabold text-foreground [overflow-wrap:anywhere]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 max-w-[65ch] text-pretty text-sm leading-relaxed text-muted-foreground @3xl:text-base">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  )
}

export default PageHeader
