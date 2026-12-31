import { Link } from "@tanstack/react-router"
import { CalendarDays } from "lucide-react"
import type { ReactNode } from "react"
import { useI18n } from "@/i18n"
import { usePlan } from "./workflow"
export function PlanContext({ children }: { children: ReactNode }) {
  const plan = usePlan()
  const { t, formatDate } = useI18n()
  if (!plan.id) return children
  const e = plan.entry
  if (!e)
    return (
      <Link to="/planner">
        {t(plan.loading ? "Loading..." : "This plan is unavailable.")}
      </Link>
    )
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-sm">
        <Link
          className="flex min-h-11 items-center gap-2 font-bold"
          to="/planner"
          search={{ day: e.day }}
        >
          <CalendarDays className="size-4" />
          {t("Back to daily plan")}
        </Link>
        <span className="truncate">
          {e.title} · {t(e.kind === "story" ? "Story" : "Post")} ·{" "}
          {formatDate(`${e.day}T12:00Z`)}
        </span>
      </div>
      {children}
    </>
  )
}
