import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const covers = {
  catalog:
    "bg-[url('/assets/images/login-jewelry-dark.jpg')] bg-cover bg-center",
  library: "bg-[url('/studio/campaign.webp')] bg-cover bg-[center_54%]",
  models:
    "bg-[url('/studio/details.webp')] bg-[length:203%_203%] bg-left-bottom min-h-full aspect-square",
  assets: "bg-[url('/assets/images/zarnegar-hero.jpg')] bg-cover bg-center",
}

/** Photo leads collection pages. Working views keep their tools close to the title. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
  cover,
  icon: Icon,
}: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
  cover?: keyof typeof covers
  icon?: LucideIcon
}) {
  return (
    <div
      data-page-header
      data-cover={cover}
      className={cn(
        "relative flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-4",
        cover &&
          "apple-card isolate flex-col items-start justify-center overflow-hidden rounded-[22px] bg-card p-4 @sm:p-6 @[46rem]:min-h-48 @[46rem]:pe-[43%] @5xl:py-8 @5xl:ps-8",
        className,
      )}
    >
      {cover && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 end-0 -z-10 h-24 w-[33%] overflow-hidden [mask-image:linear-gradient(to_bottom,black_58%,transparent)] @[46rem]:h-full @[46rem]:w-[46%] @[46rem]:[mask-image:none]"
        >
          <div
            className={cn(
              "absolute top-1/2 w-full -translate-y-1/2 bg-no-repeat [mask-image:linear-gradient(to_right,transparent,black_45%)] rtl:[mask-image:linear-gradient(to_left,transparent,black_45%)]",
              cover !== "models" && "h-full",
              covers[cover],
            )}
          />
        </div>
      )}
      <div
        className={cn(
          "flex min-w-0 max-w-full items-center gap-3 @sm:gap-4",
          cover ? "pe-[28%] @[46rem]:pe-0" : "flex-[1_1_17rem]",
        )}
      >
        {Icon && (
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary @sm:size-14">
            <Icon aria-hidden className="size-6 @sm:size-7" strokeWidth={1.7} />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-balance text-[clamp(1.625rem,4cqi,2.25rem)] leading-[1.35] font-extrabold text-foreground [overflow-wrap:anywhere]">
            {title}
          </h1>
          {subtitle && (
            <div className="mt-1 max-w-[65ch] text-pretty text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere] @3xl:text-base">
              {subtitle}
            </div>
          )}
        </div>
      </div>
      {actions && (
        <div
          className={cn(
            "flex min-w-0 max-w-full flex-wrap items-center gap-2 [&_[data-slot=button]]:max-w-full [&_[data-slot=button]]:h-auto [&_[data-slot=button]]:min-h-11 [&_[data-slot=button]]:whitespace-normal",
            cover && "w-full",
          )}
        >
          {actions}
        </div>
      )}
    </div>
  )
}

export default PageHeader
