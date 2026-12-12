import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Atelier page header: serif title, optional subtitle, action row,
 * hairline rule underneath — used by every page.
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
    <div className={cn("mb-6", className)}>
      <div className="anim flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground md:text-[1.75rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="mt-4 h-px bg-border" />
    </div>
  )
}

export default PageHeader
