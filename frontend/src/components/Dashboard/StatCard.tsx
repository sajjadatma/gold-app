import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Atelier stat plate: small-caps kicker, big serif numeral, caption,
 * optional status chip. Matches docs/design/change_v1.html.
 */
export function StatCard({
  kicker,
  value,
  caption,
  chip,
  tone = "card",
  className,
}: {
  kicker: string
  value: ReactNode
  caption?: string
  chip?: ReactNode
  tone?: "card" | "honey" | "sage" | "terracotta"
  className?: string
}) {
  const tones = {
    card: "bg-card",
    honey: "bg-stat-honey",
    sage: "bg-stat-sage",
    terracotta: "bg-stat-terracotta",
  }

  return (
    <div
      className={cn(
        "anim rounded-[14px] border border-border p-5 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(160,120,60,0.12)]",
        tones[tone],
        className,
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {kicker}
      </p>
      <p className="font-heading mt-1.5 text-[2rem] font-semibold leading-none text-foreground">
        {value}
      </p>
      {caption ? (
        <p className="mt-1.5 text-sm text-muted-foreground">{caption}</p>
      ) : null}
      {chip ? <div className="mt-3">{chip}</div> : null}
    </div>
  )
}

export default StatCard
