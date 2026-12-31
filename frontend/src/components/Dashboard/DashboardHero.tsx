import { Link } from "@tanstack/react-router"
import { ChevronRight, ImagePlus, Sparkles } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

export function DashboardHero({
  title,
  brandName,
  productCount,
  children,
}: {
  title: string
  brandName: string
  productCount?: number
  children: ReactNode
}) {
  const { t, formatNumber } = useI18n()
  return (
    <section
      data-dashboard-hero
      className="apple-card relative isolate min-w-0 overflow-hidden rounded-[22px] bg-card"
    >
      <div className="relative h-28 @sm:h-36 @[46rem]:absolute @[46rem]:inset-y-0 @[46rem]:end-0 @[46rem]:h-full @[46rem]:w-[53%] [&_[data-dashboard-photo]]:h-full [&_[data-dashboard-photo]]:min-h-0">
        {children}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-card to-transparent to-40% @[46rem]:bg-linear-to-r @[46rem]:rtl:bg-linear-to-l"
        />
      </div>
      <div className="relative px-4 pb-5 @sm:px-6 @sm:pb-6 @[46rem]:w-[55%] @[46rem]:py-8 @5xl:px-10 @5xl:py-10">
        <Link
          to="/products"
          className="-my-2 inline-flex min-h-11 max-w-full items-center gap-2 text-sm text-muted-foreground hover:text-primary"
        >
          <bdi className="truncate font-bold text-primary">{brandName}</bdi>
          {productCount !== undefined && (
            <>
              <span aria-hidden>·</span>
              <span className="min-w-0">
                {t(
                  productCount === 1
                    ? "{count} piece in the catalog"
                    : "{count} pieces in the catalog",
                  { count: formatNumber(productCount) },
                )}
              </span>
            </>
          )}
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 rtl:rotate-180"
          />
        </Link>
        <h1 className="mt-2 text-balance text-[clamp(1.75rem,4cqi,2.5rem)] font-extrabold leading-[1.35] [overflow-wrap:anywhere]">
          {title}
        </h1>
        <div className="mt-5 grid gap-2 @[27rem]:flex @[27rem]:flex-wrap @5xl:mt-7 @5xl:gap-3">
          <Button asChild>
            <Link to="/studio">
              <Sparkles aria-hidden />
              {t("Generate image")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/products/new">
              <ImagePlus aria-hidden />
              {t("Upload a product photo")}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
