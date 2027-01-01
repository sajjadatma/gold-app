import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useLocation } from "@tanstack/react-router"
import {
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Ellipsis,
  Lightbulb,
  Plus,
} from "lucide-react"
import { useId, useState } from "react"
import { type PlannerPublic, ZarnegarService } from "@/client"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { ProductImage } from "@/components/Products/ProductImage"
import { EmptyState } from "@/components/Shell/EmptyState"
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
}
function state(e: PlannerPublic) {
  if (e.published_at) return "Published"
  if (e.ready) return "Ready to publish"
  return "Preparing"
}
function action(e: PlannerPublic, owner: boolean) {
  if (e.published_at) return "View"
  if (e.ready) return "Get output"
  if (e.draft_status === "needs_approval") return owner ? "Review" : "View"
  if (e.draft_status === "rejected") return "Correct draft"
  if (["processing", "queued"].includes(e.generation_status ?? ""))
    return "View status"
  if (e.generation_status === "failed") return "Retry"
  if (e.draft_id) return "Continue"
  if (e.asset_id) return "Write caption"
  if (e.generation_id)
    return e.selected_cell != null ? "Review image" : "Choose image"
  return e.product_id || e.source_image_id ? "Create image" : "Start creating"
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
  const description = useId()
  const [open, set] = useState(false)
  const start = weekStart(day)
  const today = tehranToday()
  return (
    <section
      aria-label={t("Content calendar")}
      className="apple-card rounded-[22px] bg-card px-1.5 pb-2 pt-1 @sm:px-3 @sm:pb-3 @sm:pt-2"
    >
      <div className="mb-2 flex flex-wrap items-center gap-0 @sm:gap-1">
        <Dialog open={open} onOpenChange={set}>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              className="min-w-0 gap-1 px-1 font-bold @max-[17rem]:basis-full @sm:gap-2 @sm:px-2 @sm:text-base"
            >
              <CalendarDays className="hidden @sm:block text-primary" />
              <span className="hidden @xs:block">
                {formatDate(`${day}T12:00:00Z`, {
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <span className="@xs:hidden">
                {formatDate(`${day}T12:00:00Z`, {
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <ChevronDown className="size-4 text-muted-foreground" />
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
          className="ms-auto px-2 @sm:me-2 @sm:px-4"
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
      <div className="grid grid-cols-7 gap-0.5 border-t pt-2 @sm:gap-1 @sm:pt-3">
        {Array.from({ length: 7 }, (_, i) => {
          const date = add(start, i),
            iso = `${date}T12:00:00Z`,
            list = entries.filter((e) => e.day === date)
          return (
            <button
              type="button"
              key={date}
              aria-describedby={description + date}
              aria-current={date === today ? "date" : undefined}
              aria-pressed={day === date}
              onClick={() => select(date)}
              className="grid min-w-0 cursor-pointer justify-items-center gap-1 rounded-xl py-2 text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring motion-safe:transition-[background-color,color,transform] motion-safe:duration-150 motion-safe:ease-out hover:bg-muted aria-[current=date]:ring-1 aria-[current=date]:ring-inset aria-[current=date]:ring-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground @sm:rounded-2xl"
            >
              <span className="hidden text-sm @lg:block">
                {formatDate(iso, { weekday: "long" })}
              </span>
              <span className="text-xs @lg:hidden">
                {formatDate(iso, { weekday: "narrow" })}
              </span>
              <strong className="text-[min(1.125rem,7.2cqi)] leading-6 tabular-nums">
                {formatDate(iso, { day: "numeric" })}
              </strong>
              <span hidden id={description + date}>
                {formatDate(iso, { dateStyle: "full" })} ·{" "}
                {t("Plans for the day · {count}", {
                  count: formatNumber(list.length),
                })}
              </span>
              <span
                className="flex h-3 items-center gap-0.5 text-[10px]"
                aria-hidden
              >
                {list.length <= 3 &&
                  list.map((e) => (
                    <span
                      key={e.id}
                      className={
                        "size-1.5 rounded-full !bg-current " +
                        (day === date ? "" : states[state(e)])
                      }
                    />
                  ))}
                {list.length > 3 && (
                  <b className="text-xs tabular-nums">
                    {formatNumber(list.length)}
                  </b>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function DayProgress({
  total,
  published,
}: {
  total: number
  published: number
}) {
  const { t, formatNumber } = useI18n()
  if (!total) return null
  const done = total === published
  const text = t("{published} of {total} published", {
    published: formatNumber(published),
    total: formatNumber(total),
  })
  return (
    <div className="grid gap-2">
      <div
        className="flex flex-wrap items-center justify-between gap-1 text-sm text-muted-foreground"
        role="status"
      >
        <span>{text}</span>
        {done && (
          <strong className="text-emerald-800 dark:text-emerald-300">
            {t("All plans for this day are complete")}
          </strong>
        )}
      </div>
      <progress
        aria-label={text}
        value={published}
        max={total}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted accent-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary"
      />
    </div>
  )
}

export function Calendar({
  brandId,
  todayOnly = false,
}: {
  brandId: string
  todayOnly?: boolean
}) {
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
  const day = todayOnly ? today : (choice ?? today)
  const [copy, setCopy] = useState<PlannerPublic>()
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
  const list = (week.data?.filter((e) => e.day === day) ?? []).sort((a, b) =>
    (a.planned_time || "24:00").localeCompare(b.planned_time || "24:00"),
  )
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
    options.unshift(
      e.kind === "post" ? "Create story from post" : "Create post from story",
    )
    return (
      <article
        key={e.id}
        className="apple-card relative grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-[22px] bg-card p-3 @[320px]:grid-cols-[5.5rem_minmax(0,1fr)] @[430px]:grid-cols-[6rem_minmax(0,1fr)_auto] @[430px]:gap-4 @[430px]:p-4 @[430px]:pe-14"
      >
        <div className="grid aspect-square place-items-center overflow-hidden rounded-2xl bg-muted text-muted-foreground">
          {e.thumbnail_id ? (
            <GeneratedImage brandId={brandId} assetId={e.thumbnail_id} />
          ) : e.original_id ? (
            <ProductImage
              brandId={brandId}
              imageId={e.original_id}
              className="size-full object-contain"
            />
          ) : (
            <Lightbulb />
          )}
        </div>
        <div className="min-w-0">
          <div className="-me-2 -mt-2 flex items-center justify-between @[430px]:m-0 @[430px]:mb-1">
            <span className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <Clock3 className="size-3.5" aria-hidden />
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
                  className="@[430px]:absolute @[430px]:end-2 @[430px]:top-1/2 @[430px]:-translate-y-1/2"
                  aria-label={t("Plan actions")}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {options.map((op) => (
                  <DropdownMenuItem
                    key={op}
                    variant={op === "Delete" ? "destructive" : "default"}
                    className="min-h-11"
                    disabled={change.isPending}
                    onSelect={() =>
                      op === "Create story from post" ||
                      op === "Create post from story"
                        ? setCopy(e)
                        : op === "Edit" || op === "Reschedule"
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
          <h3 className="line-clamp-2 font-bold [overflow-wrap:anywhere]">
            {e.title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-lg px-2 py-1 ${states[status]}`}>
              {t(status)}
            </span>
            {e.overdue && (
              <span className="text-destructive">{t("Overdue")}</span>
            )}
            {note && !e.published_at && <span>{t(note)}</span>}
          </div>
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-1 @[430px]:col-span-1 @[430px]:flex-col">
          {e.day <= today && !e.published_at && (
            <Button
              size="sm"
              variant="ghost"
              className="min-h-11 text-muted-foreground"
              disabled={change.isPending}
              onClick={() => change.mutate({ e, op: "Move to tomorrow" })}
            >
              {t("Move to tomorrow")}
            </Button>
          )}
          <Button
            className="grow @[430px]:order-first @[430px]:w-full"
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
  const grid = "grid gap-3"
  return (
    <div className="@container min-w-0 space-y-4">
      {!todayOnly && (
        <Week day={day} select={setDay} entries={week.data ?? []} />
      )}
      <section data-day-plans className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">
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
          <div className="flex flex-wrap items-center gap-1">
            {todayOnly && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/planner">{t("Full calendar")}</Link>
              </Button>
            )}
            <Button onClick={() => setForm(null)}>
              <Plus />
              {t("Add entry")}
            </Button>
          </div>
        </div>
        {!week.isError && (
          <DayProgress
            total={list.length}
            published={list.filter((e) => e.published_at).length}
          />
        )}
        {week.isPending ? (
          <p role="status">{t("Loading...")}</p>
        ) : week.isError ? (
          <Button variant="outline" onClick={() => week.refetch()}>
            {t("Could not load plans")} · {t("Retry")}
          </Button>
        ) : list.length ? (
          <div className={grid}>{list.map(card)}</div>
        ) : (
          <EmptyState
            icon={CalendarPlus}
            heading="h3"
            title={t("Nothing planned for this day yet.")}
            hint={t("Start with a product, photo or idea.")}
            className="py-6 @2xl:py-8"
          />
        )}
      </section>
      {day === today && !!backlog.data?.count && (
        <details className="rounded-2xl border px-4">
          <summary className="cursor-pointer py-3 text-sm font-semibold marker:text-primary">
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
      {copy && (
        <QuickPlan
          day={copy.day < today ? today : copy.day}
          initialKind={copy.kind === "post" ? "story" : "post"}
          title={copy.title}
          source={
            copy.product_id
              ? { product_id: copy.product_id }
              : copy.source_image_id
                ? { source_image_id: copy.source_image_id }
                : copy.asset_id
                  ? { asset_id: copy.asset_id }
                  : copy.draft_id
                    ? { draft_id: copy.draft_id }
                    : undefined
          }
          close={(d) => {
            setCopy(undefined)
            if (d) setDay(d)
          }}
        />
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
