import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Atelier empty state: soft icon plate, one line of guidance, one action.
 */
export function EmptyState({
  icon: Icon,
  title,
  heading: Heading = "h2",
  hint,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  heading?: "h1" | "h2" | "h3"
  hint?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "apple-card flex min-w-0 flex-col items-center justify-center gap-2 rounded-[22px] bg-card px-5 py-8 text-center @2xl:py-12",
        className,
      )}
    >
      <span className="mb-4 grid size-14 place-items-center rounded-[18px] bg-secondary text-primary ring-8 ring-secondary/35">
        <Icon className="size-6" aria-hidden />
      </span>
      <Heading className="font-heading text-lg font-bold text-balance text-foreground @xl:text-xl">
        {title}
      </Heading>
      {hint ? (
        <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {action ? <div className="mt-3 max-w-full">{action}</div> : null}
    </div>
  )
}

export default EmptyState
