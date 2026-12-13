import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { GenerationsService } from "@/client"
import { Skeleton } from "@/components/ui/skeleton"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-success/15 text-success",
  succeeded: "bg-success/15 text-success",
  done: "bg-success/15 text-success",
  running: "bg-warning/15 text-warning anim-pulse-soft",
  processing: "bg-warning/15 text-warning anim-pulse-soft",
  pending: "bg-warning/15 text-warning",
  failed: "bg-destructive/15 text-destructive",
  error: "bg-destructive/15 text-destructive",
}

function StatusChip({ status }: { status: string }) {
  const { t } = useI18n()
  return (
    <span
      className={cn(
        "rounded-full px-3 py-0.5 text-xs font-semibold",
        STATUS_STYLES[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {t(status.charAt(0).toUpperCase() + status.slice(1))}
    </span>
  )
}

export function GenerationsLedger() {
  const { brand } = useBrand()
  const { t, formatDate } = useI18n()

  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard-generations", brand?.id],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const generations = (data?.data ?? []).slice(0, 5)

  return (
    <div className="anim anim-d3 rounded-[14px] border border-border bg-card">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="font-heading text-base font-semibold text-foreground">
          {t("Fresh from the studio")}
        </h2>
        <Link
          to="/studio"
          className="text-sm font-semibold text-[#a3641f] hover:underline dark:text-[#e9b44c]"
        >
          <span className="inline-flex items-center gap-1">
            {t("View all")} <span className="rtl-flip">→</span>
          </span>
        </Link>
      </div>
      {isLoading ? (
        <div className="space-y-2 px-5 pb-5">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          {t("Could not load generations.")}
        </p>
      ) : !generations.length ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          {t("Nothing yet — generate your first photos in the Studio.")}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {generations.map((g) => (
            <li
              key={g.id}
              className="flex items-center gap-3 px-5 py-3 text-sm"
            >
              <span
                aria-hidden
                className="h-9 w-9 shrink-0 rounded-[10px] bg-[linear-gradient(135deg,var(--primary),transparent_140%)] opacity-70"
              />
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">
                  {t("Generation")} · {g.mode}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {formatDate(g.created_at)}
                </span>
              </span>
              <span className="ms-auto">
                <StatusChip status={g.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default GenerationsLedger
