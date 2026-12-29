import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { useEffect, useState } from "react"
import {
  ContentService,
  type PlannerFields,
  type PlannerPublic,
  type PlannerSuggestion,
  ZarnegarService,
} from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DateCalendar } from "@/components/ui/date-calendar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TimePicker } from "@/components/ui/time-picker"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { formatTime } from "@/lib/persianNumber"
import { addCalendarDays, tehranToday } from "@/lib/tehranDate"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/planner")({
  component: PlannerPage,
})

function PlannerPage() {
  const { brand } = useBrand()
  return brand ? <Planner key={brand.id} brandId={brand.id} /> : <NoBrand />
}

function Planner({ brandId }: { brandId: string }) {
  const { t, formatDate, formatNumber, calendar, language, digits } = useI18n()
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
  const [formOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [time, setTime] = useState("")
  const [hasTime, setHasTime] = useState(false)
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
  const [suggestions, setSuggestions] = useState<PlannerSuggestion[]>([])
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const suggest = useMutation({
    mutationFn: async () =>
      (await ZarnegarService.suggestPlannerEntries({ path })).data,
    onSuccess: (data) => {
      setSuggestions(data ?? [])
      setPicked(new Set(data?.length ? new Set(data.keys()) : new Set()))
    },
  })
  const saveSuggestions = useMutation({
    mutationFn: async () => {
      for (const suggestion of suggestions.filter((_, index) =>
        picked.has(index),
      )) {
        await ZarnegarService.createPlannerEntry({
          path,
          body: {
            title: suggestion.title,
            day: suggestion.day,
            kind: suggestion.kind,
          },
        })
      }
    },
    onSuccess: async () => {
      setSuggestions([])
      setPicked(new Set())
      await refresh()
      showSuccessToast(t("Suggestions added"))
    },
    onError: handleError.bind(showErrorToast),
  })
  const reset = () => {
    setEntry(null)
    setFormOpen(false)
    setTitle("")
    setTime("")
    setHasTime(false)
    setKind("post")
    setDraftId("")
  }
  const edit = (row: PlannerPublic) => {
    setEntry(row)
    setFormOpen(true)
    setTitle(row.title)
    setTime(row.planned_time?.slice(0, 5) ?? "")
    setHasTime(Boolean(row.planned_time))
    setKind(row.kind ?? "post")
    setDraftId(row.draft_id ?? "")
  }
  useEffect(() => {
    if (formOpen) document.getElementById("planner-title")?.focus()
  }, [formOpen])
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
  const dayEntries = entries.data?.filter((row) => row.day === activeDay) ?? []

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
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  id="planner-day"
                  className="w-full justify-between font-normal"
                >
                  {formatDate(`${day}T12:00:00Z`, { dateStyle: "medium" })}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t("Start date")}</DialogTitle>
                </DialogHeader>
                <DateCalendar
                  calendar={calendar}
                  language={language}
                  value={day}
                  onChange={(iso) => startWeek(iso)}
                />
              </DialogContent>
            </Dialog>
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
          <div className="col-span-full mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
            <div>
              <h2 className="font-heading text-base font-bold">
                {t("Selected day")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatDate(`${activeDay}T12:00:00Z`, {
                  dateStyle: "full",
                  timeZone: "Asia/Tehran",
                })}
              </p>
            </div>
            {!formOpen ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setFormOpen(true)}
                disabled={!!entry}
              >
                <Plus className="mr-1 h-4 w-4" />
                {t("Add entry")}
              </Button>
            ) : null}
          </div>
          {entries.isPending ? (
            <p role="status" className="col-span-full">
              {t("Loading...")}
            </p>
          ) : entries.isError ? (
            <p role="alert" className="col-span-full">
              {t("Calendar could not load.")}
            </p>
          ) : dayEntries.length === 0 ? (
            <p className="col-span-full text-sm text-muted-foreground">
              {t("Nothing planned for this day yet.")}
            </p>
          ) : (
            <ul className="col-span-full space-y-2">
              {dayEntries.map((row) => (
                <li
                  key={row.id}
                  className="anim flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-border/70 bg-card/70 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-words font-semibold">{row.title}</p>
                      <Badge
                        variant={
                          row.draft_status === "published"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {row.draft_status ? t(row.draft_status) : t("Planned")}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {row.planned_time
                        ? formatTime(row.planned_time, language, digits)
                        : t("Any time")}{" "}
                      · {t(row.kind === "post" ? "Post" : "Story")}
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
                    <LoadingButton
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (window.confirm(t("Remove this calendar entry?")))
                          remove.mutate(row)
                      }}
                      disabled={save.isPending || remove.isPending}
                      loading={
                        remove.isPending && remove.variables?.id === row.id
                      }
                    >
                      {t("Remove")}
                    </LoadingButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      {formOpen ? (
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
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="planner-has-time"
                    checked={hasTime}
                    onCheckedChange={(checked) => {
                      setHasTime(checked === true)
                      if (checked !== true) setTime("")
                    }}
                  />
                  <Label htmlFor="planner-has-time">
                    {t("Set a time (optional)")}
                  </Label>
                </div>
                {hasTime ? (
                  <TimePicker
                    id="planner-time"
                    value={time || "00:00"}
                    onChange={setTime}
                  />
                ) : null}
              </div>
              <div className="space-y-1">
                <Label htmlFor="planner-kind">{t("Format")}</Label>
                <Select
                  value={kind}
                  onValueChange={(value) =>
                    setKind(value === "story" ? "story" : "post")
                  }
                >
                  <SelectTrigger
                    id="planner-kind"
                    className="w-full"
                    aria-label={t("Format")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="post">{t("Post")}</SelectItem>
                    <SelectItem value="story">{t("Story")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="planner-draft">
                  {t("Linked content (optional)")}
                </Label>
                <Select
                  value={draftId || "__none__"}
                  onValueChange={(value) =>
                    setDraftId(value === "__none__" ? "" : value)
                  }
                >
                  <SelectTrigger
                    id="planner-draft"
                    className="w-full"
                    aria-label={t("Linked content (optional)")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">
                      {t("Standalone idea")}
                    </SelectItem>
                    {drafts.data?.data.map((draft, index) => (
                      <SelectItem key={draft.id} value={draft.id}>
                        {draft.caption.trim().slice(0, 65) ||
                          `${t("Content draft")} ${formatNumber(index + 1)}`}{" "}
                        · {t(draft.status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {drafts.isError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {t("Content could not load.")}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <LoadingButton
                  type="submit"
                  disabled={remove.isPending || !title.trim()}
                  loading={save.isPending}
                >
                  {t("Save calendar entry")}
                </LoadingButton>
                <Button
                  type="button"
                  variant="outline"
                  disabled={save.isPending || remove.isPending}
                  onClick={reset}
                >
                  {t("Cancel")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("AI content ideas")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {suggest.isPending ? (
            <p role="status">{t("Thinking...")}</p>
          ) : suggestions.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <LoadingButton
                size="sm"
                variant="outline"
                onClick={() => suggest.mutate()}
                loading={suggest.isPending}
              >
                {t("Suggest content for this week")}
              </LoadingButton>
              <span className="text-sm text-muted-foreground">
                {t("Editable proposals are saved only when you confirm them.")}
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              {suggestions.map((suggestion, index) => (
                <div
                  key={index}
                  className="anim flex flex-wrap items-center gap-3 rounded-lg border p-3"
                >
                  <Checkbox
                    aria-label={t("Include {title}", {
                      title: suggestion.title,
                    })}
                    checked={picked.has(index)}
                    onCheckedChange={(checked) => {
                      setPicked((previous) => {
                        const next = new Set(previous)
                        if (checked) next.add(index)
                        else next.delete(index)
                        return next
                      })
                    }}
                  />
                  <Input
                    className="h-9 min-w-0 flex-1"
                    value={suggestion.title}
                    onChange={(event) =>
                      setSuggestions((previous) =>
                        previous.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, title: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <span className="text-sm text-muted-foreground">
                    {formatDate(`${suggestion.day}T12:00:00Z`, {
                      dateStyle: "medium",
                      timeZone: "Asia/Tehran",
                    })}{" "}
                    · {t(suggestion.kind ?? "post")}
                  </span>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <LoadingButton
                  size="sm"
                  onClick={() => saveSuggestions.mutate()}
                  disabled={picked.size === 0}
                  loading={saveSuggestions.isPending}
                >
                  {saveSuggestions.isPending
                    ? t("Saving...")
                    : t("Add selected to calendar")}
                </LoadingButton>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSuggestions([])
                    setPicked(new Set())
                  }}
                >
                  {t("Discard")}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
