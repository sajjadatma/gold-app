import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useLocation } from "@tanstack/react-router"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Lightbulb,
  Plus,
} from "lucide-react"
import { useState } from "react"
import { type PlannerPublic, ZarnegarService } from "@/client"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { ProductImage } from "@/components/Products/ProductImage"
import { Button } from "@/components/ui/button"
import { DateCalendar } from "@/components/ui/date-calendar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { formatTime } from "@/lib/persianNumber"
import { addCalendarDays as add, tehranToday } from "@/lib/tehranDate"
import { handleError } from "@/utils"
import { QuickPlan } from "./QuickPlan"
import { patch, useResume } from "./workflow"

const states = {
  Published: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  "Ready to publish": "bg-violet-500/15 text-violet-800 dark:text-violet-300",
  Preparing: "bg-amber-500/15 text-amber-900 dark:text-amber-300",
  Planned: "bg-muted text-muted-foreground",
}
function state(e: PlannerPublic) {
  if (e.published_at) return "Published"
  if (e.ready) return "Ready to publish"
  return e.draft_id || e.asset_id || e.generation_id ? "Preparing" : "Planned"
}
function action(e: PlannerPublic, owner: boolean) {
  if (e.published_at) return "View"
  if (e.ready) return "Get output"
  if (e.draft_status === "needs_approval") return owner ? "Review" : "View"
  if (e.draft_status === "rejected") return "Correct draft"
  if (["processing", "queued"].includes(e.generation_status ?? ""))
    return "View status"
  return state(e) === "Planned" ? "Start" : "Continue"
}
function weekStart(date: string) {
  return add(date, -((new Date(`${date}T12:00Z`).getUTCDay() + 1) % 7))
}
export function Week({
  day,
  select,
  entries,
}: {
  day: string
  select: (d: string) => void
  entries: PlannerPublic[]
}) {
  const { t, formatDate, formatNumber, language, calendar } = useI18n()
  const [open, set] = useState(false)
  const start = weekStart(day)
  const today = tehranToday()
  return (
    <section
      aria-label={t("Content calendar")}
      className="apple-card rounded-3xl bg-card p-2 sm:p-4"
    >
      <div className="mb-2 flex items-center gap-1">
        <Dialog open={open} onOpenChange={set}>
          <DialogTrigger asChild>
            <Button variant="ghost" className="px-2 font-bold">
              <CalendarDays />
              {formatDate(`${day}T12:00:00Z`, {
                month: "long",
                year: "numeric",
              })}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("Start date")}</DialogTitle>
            </DialogHeader>
            <DateCalendar
              value={day}
              language={language}
              calendar={calendar}
              onChange={(iso) => {
                select(iso)
                set(false)
              }}
            />
          </DialogContent>
        </Dialog>
        <Button
          variant="outline"
          className="ms-auto px-3"
          onClick={() => select(today)}
        >
          {t("Today")}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Previous week")}
          onClick={() => select(add(day, -7))}
        >
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Next week")}
          onClick={() => select(add(day, 7))}
        >
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 sm:gap-2">
        {Array.from({ length: 7 }, (_, i) => {
          const date = add(start, i),
            iso = `${date}T12:00:00Z`,
            list = entries.filter((e) => e.day === date)
          return (
            <button
              type="button"
              key={date}
              aria-label={
                formatDate(iso, { dateStyle: "full" }) +
                " · " +
                formatNumber(list.length)
              }
              aria-current={date === today ? "date" : undefined}
              aria-pressed={day === date}
              onClick={() => select(date)}
              className="grid cursor-pointer justify-items-center gap-1 rounded-xl py-2 text-muted-foreground transition-colors hover:bg-secondary aria-[current=date]:ring-1 aria-[current=date]:ring-inset aria-[current=date]:ring-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:rounded-2xl"
            >
              <span className="hidden text-xs sm:block">
                {formatDate(iso, { weekday: "long" })}
              </span>
              <span className="text-xs sm:hidden">
                {formatDate(iso, { weekday: "narrow" })}
              </span>
              <strong className="text-lg">
                {formatDate(iso, { day: "numeric" })}
              </strong>
              <span
                className="flex h-3 items-center gap-0.5 text-[10px]"
                aria-hidden
              >
                {list.slice(0, 3).map((e) => (
                  <span
                    key={e.id}
                    className={
                      "size-1.5 rounded-full !bg-current " +
                      (day === date ? "" : states[state(e)])
                    }
                  />
                ))}
                {list.length > 3 && `+${formatNumber(list.length - 3)}`}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function Calendar({ brandId }: { brandId: string }) {
  const { brand } = useBrand()
  const { t, formatDate, formatNumber, language, digits, dir } = useI18n()
  const { showErrorToast } = useCustomToast()
  const cache = useQueryClient()
  const resume = useResume(brandId)
  const today = tehranToday()
  const search = useLocation({ select: (l) => l.searchStr })
  const initial = new URLSearchParams(search).get("day")
  const [choice, setDay] = useState(
    initial &&
      /^\d{4}-\d\d-\d\d$/.test(initial) &&
      Number.isFinite(Date.parse(initial))
      ? initial
      : undefined,
  )
  const day = choice ?? today
  const [form, setForm] = useState<PlannerPublic | null>()
  const [offset, page] = useState(0)
  const start = weekStart(day)
  const path = { brand_id: brandId }
  const week = useQuery({
    queryKey: ["planner", brandId, "week", start],
    queryFn: async () =>
      (
        await ZarnegarService.listPlannerEntries({
          path,
          query: { start, end: add(start, 6) },
        })
      ).data,
    retry: false,
    refetchInterval: 30000,
  })
  const backlog = useQuery({
    queryKey: ["planner", brandId, "backlog", today, offset],
    enabled: day === today,
    queryFn: async () =>
      (await ZarnegarService.plannerBacklog({ path, query: { offset } })).data,
    refetchInterval: 60000,
  })
  const change = useMutation({
    mutationFn: async ({ e, op }: { e: PlannerPublic; op: string }) => {
      if (op === "Delete") {
        if (
          window.confirm(
            t("Remove only this plan? Saved content will be kept."),
          )
        )
          await ZarnegarService.deletePlannerEntry({
            path: { ...path, entry_id: e.id },
            query: { version: e.version },
          })
      } else if (op === "Undo publication" || op === "Mark as published") {
        if (
          window.confirm(
            t(
              e.published_at
                ? "Undo this confirmation?"
                : "Have you published this content?",
            ),
          )
        )
          await patch(brandId, e, { published: !e.published_at })
      } else
        await patch(brandId, e, {
          day: op === "Move to today" ? today : add(today, 1),
        })
    },
    onError: handleError.bind(showErrorToast),
    onSettled: async () => {
      page(0)
      await cache.invalidateQueries({ queryKey: ["planner", brandId] })
      void cache.invalidateQueries({ queryKey: ["inbox", brandId] })
    },
  })
  const list = week.data?.filter((e) => e.day === day) ?? []
  function card(e: PlannerPublic) {
    const status = state(e)
    const note =
      e.generation_status === "failed"
        ? "Generation failed"
        : e.integrity === "failed"
          ? "Integrity failed"
          : e.draft_status === "rejected"
            ? "Needs correction"
            : e.draft_status === "needs_approval"
              ? "Needs approval"
              : e.integrity === "needs_review" && !e.ready
                ? "Check image details"
                : ""
    const options = e.published_at
      ? ["Undo publication", "Delete"]
      : [
          ...(e.ready ? ["Mark as published"] : []),
          ...(e.day < today ? ["Move to today"] : []),
          "Move to tomorrow",
          "Reschedule",
          "Edit",
          "Delete",
        ]
    return (
      <article
        key={e.id}
        className="apple-card grid min-w-0 grid-cols-[6rem_1fr] items-center gap-3 rounded-3xl bg-card p-3 sm:grid-cols-[7rem_1fr]"
      >
        <div className="grid aspect-square place-items-center overflow-hidden rounded-2xl bg-muted text-muted-foreground">
          {e.thumbnail_id ? (
            <GeneratedImage brandId={brandId} assetId={e.thumbnail_id} />
          ) : e.original_id ? (
            <ProductImage brandId={brandId} imageId={e.original_id} />
          ) : (
            <Lightbulb />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {e.day !== day &&
                `${formatDate(`${e.day}T12:00Z`, {
                  day: "numeric",
                  month: "short",
                })} · `}
              {e.planned_time
                ? formatTime(e.planned_time, language, digits)
                : t("Any time")}{" "}
              · {t(e.kind === "story" ? "Story" : "Post")}
            </span>
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("Plan actions")}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {options.map((op) => (
                  <DropdownMenuItem
                    key={op}
                    className="min-h-11"
                    disabled={change.isPending}
                    onSelect={() =>
                      op === "Edit" || op === "Reschedule"
                        ? setForm(e)
                        : change.mutate({ e, op })
                    }
                  >
                    {t(op)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <h3 className="line-clamp-2 break-words font-bold">{e.title}</h3>
          <div className="my-2 flex flex-wrap items-center gap-1 text-xs">
            <span className={`rounded-full px-2 py-1 ${states[status]}`}>
              {t(status)}
            </span>
            {e.overdue && (
              <span className="text-destructive">{t("Overdue")}</span>
            )}
            {note && !e.published_at && <span>{t(note)}</span>}
          </div>
          <Button
            className="w-full"
            disabled={resume.isPending}
            variant={e.published_at ? "outline" : "secondary"}
            onClick={() => resume.mutate(e)}
          >
            {t(action(e, brand?.role === "owner"))}
          </Button>
        </div>
      </article>
    )
  }
  const grid = "grid gap-3 @[680px]:grid-cols-2 @[1060px]:grid-cols-3"
  return (
    <div className="min-w-0 space-y-4">
      <Week day={day} select={setDay} entries={week.data ?? []} />
      {day === today && !!backlog.data?.count && (
        <details className="rounded-2xl border px-4">
          <summary className="cursor-pointer py-3 text-sm font-semibold">
            {t("{count} unfinished from previous days", {
              count: formatNumber(backlog.data.count),
            })}
          </summary>
          <div className={`${grid} pb-3`}>{backlog.data.entries.map(card)}</div>
          {offset > 0 && (
            <Button variant="ghost" onClick={() => page(offset - 10)}>
              {t("Previous")}
            </Button>
          )}
          {offset + 10 < backlog.data.count && (
            <Button variant="ghost" onClick={() => page(offset + 10)}>
              {t("Next")}
            </Button>
          )}
        </details>
      )}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">
            {t(day === today ? "Today's plan" : "Daily plan")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {formatDate(`${day}T12:00Z`, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
        </div>
        <Button onClick={() => setForm(null)}>
          <Plus />
          {t("Add entry")}
        </Button>
      </div>
      {week.isPending ? (
        <p role="status">{t("Loading...")}</p>
      ) : week.isError ? (
        <Button variant="outline" onClick={() => week.refetch()}>
          {t("Could not load plans")} · {t("Retry")}
        </Button>
      ) : list.length ? (
        <div className={grid}>{list.map(card)}</div>
      ) : (
        <div className="rounded-2xl border border-dashed p-6 text-center">
          <strong>{t("Nothing planned for this day yet.")}</strong>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Start with a product, photo or idea.")}
          </p>
        </div>
      )}
      {form !== undefined && (
        <QuickPlan
          day={form?.day ?? day}
          entry={form ?? undefined}
          close={(d) => {
            setForm(undefined)
            if (d) setDay(d)
          }}
        />
      )}
    </div>
  )
}
