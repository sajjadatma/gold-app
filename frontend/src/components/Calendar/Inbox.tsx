import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import {
  ArrowRight,
  Bell,
  BellOff,
  CalendarDays,
  Check,
  CheckCheck,
  CircleAlert,
  FileText,
  Grid3X3,
  Image,
} from "lucide-react"
import { useState } from "react"
import { type InboxChange, type Notice, ZarnegarService } from "@/client"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { handleError } from "@/utils"
import { useResume } from "./workflow"

const labels: Record<string, [string, string]> = {
  soon: ["Publishing time is near", "Continue your plan"],
  overdue: ["Publishing time has passed", "Continue your plan"],
  failed: ["Generation failed", "Check the request in Studio"],
  grid: ["Previews ready", "Choose a preview"],
  completed: ["Image ready", "View result"],
  needs_approval: ["Needs approval", "Review content"],
  approved: ["Content approved", "Get output"],
  rejected: ["Needs correction", "Correct draft"],
}
function useInbox() {
  const { user } = useAuth()
  const { brand } = useBrand()
  const cache = useQueryClient()
  const { showErrorToast } = useCustomToast()
  const path = { brand_id: brand?.id ?? "" }
  const key = ["inbox", path.brand_id, user?.id]
  const query = useQuery({
    queryKey: key,
    enabled: !!brand && !!user,
    queryFn: async () => (await ZarnegarService.readInbox({ path })).data,
    refetchInterval: 60000,
    refetchOnWindowFocus: "always",
    retry: false,
  })
  const save = useMutation({
    mutationFn: async (body: InboxChange) =>
      (await ZarnegarService.updateInbox({ path, body })).data,
    onSuccess: (data) => cache.setQueryData(key, data),
    onError: handleError.bind(showErrorToast),
  })
  return { query, save, path }
}
export function Preferences() {
  const { query, save } = useInbox()
  const { t } = useI18n()
  const prefs = query.data?.preferences
  if (!prefs) return null
  return (
    <div className="apple-card grid gap-1 rounded-[22px] bg-card p-4 sm:p-6">
      <h2 className="mb-2 text-lg font-bold">{t("Notifications")}</h2>
      {(["reminders", "generations", "approvals"] as const).map((field, i) => (
        <label
          htmlFor={field}
          key={field}
          className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-border/70 py-2 text-sm"
        >
          <Checkbox
            id={field}
            disabled={save.isPending}
            checked={prefs[field]}
            onCheckedChange={(value) =>
              save.mutate({
                preferences: { ...prefs, [field]: value === true },
              })
            }
          />
          {t(
            [
              "Publishing reminders",
              "Image generation status",
              "Content reviews",
            ][i],
          )}
        </label>
      ))}
    </div>
  )
}
export function Inbox() {
  const { query, save, path } = useInbox()
  const { t, dir, language, formatNumber } = useI18n()
  const [open, set] = useState(false)
  const navigate = useNavigate()
  const resume = useResume(path.brand_id)
  const { showErrorToast } = useCustomToast()
  const items = query.data?.items ?? []
  const unread = items.filter((n) => !n.read).map((n) => n.key)
  const [onlyUnread, filterUnread] = useState(false)
  const visible = onlyUnread ? items.filter((n) => !n.read) : items
  const relative = new Intl.RelativeTimeFormat(language, { numeric: "auto" })
  function when(n: Notice) {
    const minutes = Math.max(
      0,
      Math.floor((Date.now() - Date.parse(n.at)) / 60000),
    )
    return minutes < 60
      ? relative.format(-minutes, "minute")
      : minutes < 1440
        ? relative.format(-Math.floor(minutes / 60), "hour")
        : relative.format(-Math.floor(minutes / 1440), "day")
  }
  async function visit(n: Notice) {
    if (!n.read) save.mutate({ read: [n.key] })
    const search = { plan: n.planner_id ?? undefined }
    if (n.draft_id)
      return navigate({
        to: "/content/$id",
        params: { id: n.draft_id },
        hash: n.kind === "approved" ? "output" : "",
        search,
      })
    if (n.generation_id)
      return navigate({
        to: "/studio/generations/$id",
        params: { id: n.generation_id },
        search,
      })
    if (n.planner_id) {
      try {
        const { data } = await ZarnegarService.readPlan({
          path: { ...path, entry_id: n.planner_id },
        })
        if (data.asset_id && !data.draft_id)
          return navigate({ to: "/planner", search: { day: data.day } })
        resume.mutate(data)
      } catch {
        showErrorToast(t("This plan is unavailable."))
        void query.refetch()
      }
    }
  }
  return (
    <DropdownMenu
      dir={dir}
      open={open}
      onOpenChange={(v) => {
        set(v)
        if (v) {
          filterUnread(false)
          void query.refetch()
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="relative shrink-0 data-[state=open]:bg-secondary"
          aria-label={t("Notifications")}
        >
          <Bell />
          {!!unread.length && (
            <span className="absolute -end-0.5 -top-0.5 ring-2 ring-background min-w-4 rounded-full bg-primary px-1 text-[11px] font-bold leading-4 text-primary-foreground">
              {formatNumber(unread.length)}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={12}
        sideOffset={8}
        className="flex flex-col max-h-[min(35rem,75dvh,var(--radix-dropdown-menu-content-available-height))] w-[min(26rem,calc(100vw-1.5rem))] max-w-none rounded-[22px] p-0 motion-reduce:animate-none"
      >
        <div className="flex min-h-14 items-center justify-between gap-1 bg-popover ps-4 pe-2">
          <strong className="text-base">{t("Notifications")}</strong>
          {!!unread.length && (
            <DropdownMenuItem
              className="min-h-11 cursor-pointer px-2 text-xs font-semibold text-primary"
              disabled={save.isPending}
              onSelect={(e) => {
                e.preventDefault()
                save.mutate({ read: unread })
              }}
            >
              <CheckCheck className="text-primary" />
              {t("Mark all as read")}
            </DropdownMenuItem>
          )}
        </div>
        {!!items.length && (
          <div className="flex shrink-0 gap-1 mx-3 mb-2 rounded-2xl bg-muted p-1">
            {[false, true].map((value) => (
              <DropdownMenuItem
                key={String(value)}
                role="menuitemradio"
                aria-checked={onlyUnread === value}
                className={
                  "min-h-11 flex-1 justify-center rounded-xl cursor-pointer font-semibold text-xs focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring " +
                  (onlyUnread === value
                    ? "bg-popover text-primary shadow-sm focus:bg-popover focus:text-primary"
                    : "text-muted-foreground")
                }
                onSelect={(e) => {
                  e.preventDefault()
                  filterUnread(value)
                }}
              >
                {value ? t("Unread") : t("All")}
                <span className="tabular-nums">
                  {formatNumber(value ? unread.length : items.length)}
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
        {!visible.length && (
          <p
            className="grid justify-items-center gap-3 px-4 py-8 text-sm text-muted-foreground"
            role="status"
          >
            {query.isSuccess && <BellOff aria-hidden />}
            {t(
              query.isPending
                ? "Loading..."
                : query.isError
                  ? "Something went wrong. Please try again."
                  : "No new notifications.",
            )}
          </p>
        )}
        <div
          key={String(onlyUnread)}
          className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin] divide-y divide-border/50 mx-2 pb-1"
        >
          {visible.map((n) => {
            const [title, cta] = labels[n.kind]
            const Icon =
              n.kind === "grid"
                ? Grid3X3
                : n.kind === "failed"
                  ? CircleAlert
                  : n.generation_id
                    ? Image
                    : n.draft_id
                      ? FileText
                      : CalendarDays
            return (
              <div key={n.key} className="flex items-center gap-1 py-1">
                <DropdownMenuItem
                  className="min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 focus:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  onSelect={() => void visit(n)}
                >
                  <span
                    className={`relative grid size-10 shrink-0 place-items-center rounded-2xl ${n.read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}
                  >
                    <Icon aria-hidden className="size-4" />
                    {!n.read && (
                      <span
                        aria-hidden
                        className="absolute end-0 top-0 size-2 rounded-full bg-primary ring-2 ring-popover"
                      />
                    )}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className={n.read ? "font-medium" : "font-bold"}>
                      {t(title)}
                    </span>
                    {n.title && (
                      <span className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                        {n.title}
                      </span>
                    )}
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                        {t(cta)}
                        <ArrowRight
                          className="size-3 rtl:rotate-180"
                          aria-hidden
                        />
                      </span>
                      <time
                        title={new Date(n.at).toLocaleString(language)}
                        dateTime={n.at}
                        className="text-muted-foreground"
                      >
                        {when(n)}
                      </time>
                    </span>
                  </span>
                </DropdownMenuItem>
                {!n.read && (
                  <DropdownMenuItem
                    disabled={save.isPending}
                    aria-label={t("Mark as read")}
                    title={t("Mark as read")}
                    className="size-11 shrink-0 text-muted-foreground cursor-pointer justify-center rounded-full focus-visible:ring-2 focus-visible:ring-ring"
                    onSelect={(e) => {
                      e.preventDefault()
                      save.mutate({ read: [n.key] })
                    }}
                  >
                    <Check />
                  </DropdownMenuItem>
                )}
              </div>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
