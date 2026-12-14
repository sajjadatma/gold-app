import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { useState } from "react"
import {
  ContentService,
  type PlannerFields,
  type PlannerPublic,
  ZarnegarService,
} from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { addCalendarDays, tehranToday } from "@/lib/tehranDate"

export const Route = createFileRoute("/_layout/planner")({
  component: PlannerPage,
})

const selectClass =
  "h-11 w-full appearance-none rounded-lg border border-input bg-transparent px-3 py-1 pe-9 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm dark:bg-input/30"

function SelectChevron() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 opacity-50"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PlannerPage() {
  const { brand } = useBrand()
  return brand ? <Planner key={brand.id} brandId={brand.id} /> : <NoBrand />
}

function Planner({ brandId }: { brandId: string }) {
  const { t, formatDate, formatNumber, locale } = useI18n()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const queryClient = useQueryClient()
  const [day, setDay] = useState(tehranToday)
  const [selectedDay, setSelectedDay] = useState<string>()
  const activeDay = selectedDay ?? day
  const startWeek = (date: string) => {
    setDay(date)
    setSelectedDay(undefined)
  }
  const [entry, setEntry] = useState<PlannerPublic | null>(null)
  const [title, setTitle] = useState("")
  const [time, setTime] = useState("")
  const [kind, setKind] = useState<"post" | "story">("post")
  const [draftId, setDraftId] = useState("")
  const path = { brand_id: brandId }
  const plannerKey = ["planner", brandId]
  const entries = useQuery({
    queryKey: [...plannerKey, day, addCalendarDays(day, 6)],
    queryFn: async () =>
      (
        await ZarnegarService.listPlannerEntries({
          path,
          query: { start: day, end: addCalendarDays(day, 6) },
        })
      ).data,
  })
  const drafts = useQuery({
    queryKey: ["drafts", brandId],
    queryFn: async () => (await ContentService.readDrafts({ path })).data,
  })
  const reset = () => {
    setEntry(null)
    setTitle("")
    setTime("")
    setKind("post")
    setDraftId("")
  }
  const edit = (row: PlannerPublic) => {
    setEntry(row)
    setTitle(row.title)
    setTime(row.planned_time?.slice(0, 5) ?? "")
    setKind(row.kind ?? "post")
    setDraftId(row.draft_id ?? "")
    document.getElementById("planner-title")?.focus()
  }
  const refresh = () => queryClient.invalidateQueries({ queryKey: plannerKey })
  const save = useMutation({
    mutationFn: async () => {
      const body: PlannerFields = {
        title,
        day: entry?.day ?? activeDay,
        planned_time: time || null,
        kind,
        draft_id: draftId || null,
      }
      if (entry) {
        return ZarnegarService.updatePlannerEntry({
          path: { ...path, entry_id: entry.id },
          body: { ...body, version: entry.version },
        })
      }
      return ZarnegarService.createPlannerEntry({ path, body })
    },
    onSuccess: async () => {
      reset()
      await refresh()
      showSuccessToast(t("Calendar entry saved"))
    },
    onError: () =>
      showErrorToast(t("Could not save the entry. Reload and try again.")),
  })
  const remove = useMutation({
    mutationFn: (row: PlannerPublic) =>
      ZarnegarService.deletePlannerEntry({
        path: { ...path, entry_id: row.id },
        query: { version: row.version },
      }),
    onSuccess: async () => {
      reset()
      await refresh()
      showSuccessToast(t("Calendar entry removed"))
    },
    onError: () =>
      showErrorToast(t("Could not remove the entry. Reload and try again.")),
  })

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-heading text-2xl font-semibold">
          {t("Content calendar")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("Plan ideas and content in Tehran time. Publish manually.")}
        </p>
      </header>
      <Card>
        <CardContent className="grid grid-cols-3 items-end gap-2 pt-2 sm:grid-cols-[auto_1fr_auto_auto] [&_button]:px-1 sm:[&_button]:px-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => startWeek(addCalendarDays(day, -7))}
          >
            {t("Previous week")}
          </Button>
          <div className="order-first col-span-3 min-w-0 space-y-2 sm:order-none sm:col-span-1">
            <Label htmlFor="planner-day">{t("Start date")}</Label>
            <Input
              id="planner-day"
              type="date"
              value={day}
              onChange={(event) => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value))
                  startWeek(event.target.value)
              }}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => startWeek(addCalendarDays(day, 7))}
          >
            {t("Next week")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => startWeek(tehranToday())}
          >
            {t("Today")}
          </Button>
          <div className="col-span-full grid grid-cols-7 gap-1 pt-2">
            {Array.from({ length: 7 }, (_, index) => {
              const date = addCalendarDays(day, index)
              const stamp = `${date}T12:00:00Z`
              const count =
                entries.data?.filter((item) => item.day === date).length ?? 0
              return (
                <button
                  key={date}
                  type="button"
                  className="choice relative"
                  aria-label={formatDate(stamp, {
                    dateStyle: "full",
                    timeZone: "Asia/Tehran",
                  })}
                  aria-pressed={date === (entry?.day ?? activeDay)}
                  disabled={!!entry}
                  onClick={() => setSelectedDay(date)}
                >
                  <span className="text-xs text-muted-foreground">
                    {formatDate(stamp, {
                      weekday: "narrow",
                      timeZone: "Asia/Tehran",
                    })}
                  </span>
                  <b>
                    {formatDate(stamp, {
                      day: "numeric",
                      timeZone: "Asia/Tehran",
                    })}
                  </b>
                  {count > 0 && (
                    <span className="absolute bottom-1 size-1 rounded-full bg-[var(--gold)]" />
                  )}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {t(entry ? "Edit calendar entry" : "Add calendar entry")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (title.trim()) save.mutate()
            }}
          >
            <p className="text-sm text-muted-foreground sm:col-span-2">
              {formatDate(`${entry?.day ?? activeDay}T12:00:00Z`, {
                dateStyle: "full",
                timeZone: "Asia/Tehran",
              })}
            </p>
            <div className="space-y-1">
              <Label htmlFor="planner-title">{t("Entry title")}</Label>
              <Input
                id="planner-title"
                required
                maxLength={160}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="planner-time">{t("Time (optional)")}</Label>
              <Input
                id="planner-time"
                dir="ltr"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="planner-kind">{t("Format")}</Label>
              <div className="relative">
                <select
                  id="planner-kind"
                  className={selectClass}
                  value={kind}
                  onChange={(event) =>
                    setKind(event.target.value === "story" ? "story" : "post")
                  }
                >
                  <option value="post">{t("Post")}</option>
                  <option value="story">{t("Story")}</option>
                </select>
                <SelectChevron />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="planner-draft">
                {t("Linked content (optional)")}
              </Label>
              <div className="relative">
                <select
                  id="planner-draft"
                  className={selectClass}
                  value={draftId}
                  onChange={(event) => setDraftId(event.target.value)}
                >
                  <option value="">{t("Standalone idea")}</option>
                  {drafts.data?.data.map((draft, index) => (
                    <option key={draft.id} value={draft.id}>
                      {draft.caption.trim().slice(0, 65) ||
                        `${t("Content draft")} ${formatNumber(index + 1)}`}{" "}
                      · {t(draft.status)}
                    </option>
                  ))}
                </select>
                <SelectChevron />
              </div>
              {drafts.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {t("Content could not load.")}
                </p>
              ) : null}
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button
                type="submit"
                disabled={save.isPending || remove.isPending || !title.trim()}
              >
                {t("Save calendar entry")}
              </Button>
              {entry ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={save.isPending || remove.isPending}
                  onClick={reset}
                >
                  {t("Cancel")}
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {entries.isPending ? <p role="status">{t("Loading...")}</p> : null}
      {entries.isError ? (
        <p role="alert">{t("Calendar could not load.")}</p>
      ) : null}
      {entries.data?.length === 0 ? (
        <p className="text-muted-foreground">
          {t("Nothing planned this week.")}
        </p>
      ) : null}
      <ul className="space-y-2">
        {entries.data?.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3"
          >
            <div className="min-w-0">
              <p className="break-words font-medium">{row.title}</p>
              <p className="text-sm text-muted-foreground">
                {formatDate(`${row.day}T12:00:00Z`, {
                  dateStyle: "medium",
                  timeZone: "Asia/Tehran",
                })}{" "}
                ·{" "}
                {row.planned_time
                  ? new Intl.DateTimeFormat(locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "UTC",
                      hourCycle: "h23",
                    }).format(new Date(`2000-01-01T${row.planned_time}Z`))
                  : t("Any time")}{" "}
                · {t(row.kind === "post" ? "Post" : "Story")}
                {row.draft_status ? ` · ${t(row.draft_status)}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {row.draft_id ? (
                <Button size="sm" variant="outline" asChild>
                  <Link to="/content/$id" params={{ id: row.draft_id }}>
                    {t("Open content")}
                  </Link>
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={() => edit(row)}
                disabled={save.isPending || remove.isPending}
              >
                {t("Edit")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (window.confirm(t("Remove this calendar entry?")))
                    remove.mutate(row)
                }}
                disabled={save.isPending || remove.isPending}
              >
                {t("Remove")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
