import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Bell, CalendarDays, Check, FileText, Image } from "lucide-react"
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
    <div className="grid gap-2 rounded-2xl border bg-card p-4">
      <h2 className="font-bold">{t("Notifications")}</h2>
      {(["reminders", "generations", "approvals"] as const).map((field, i) => (
        <label
          htmlFor={field}
          key={field}
          className="flex min-h-11 items-center gap-3 text-sm"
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
        if (v) void query.refetch()
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="relative shrink-0"
          aria-label={t("Notifications")}
        >
          <Bell />
          {!!unread.length && (
            <span className="absolute end-0 top-0 min-w-5 rounded-full bg-primary px-1 text-xs leading-5 text-primary-foreground">
              {formatNumber(unread.length)}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 p-2">
        <div className="flex items-center justify-between px-2">
          <strong>{t("Notifications")}</strong>
          {!!unread.length && (
            <DropdownMenuItem
              disabled={save.isPending}
              onSelect={(e) => {
                e.preventDefault()
                save.mutate({ read: unread })
              }}
            >
              {t("Mark all as read")}
            </DropdownMenuItem>
          )}
        </div>
        {!items.length && (
          <p className="p-4 text-sm text-muted-foreground">
            {t(
              query.isPending
                ? "Loading..."
                : query.isError
                  ? "Something went wrong. Please try again."
                  : "No new notifications.",
            )}
          </p>
        )}
        {items.map((n) => {
          const [title, cta] = labels[n.kind]
          const Icon = n.generation_id
            ? Image
            : n.draft_id
              ? FileText
              : CalendarDays
          return (
            <div
              key={n.key}
              className={
                "mt-1 flex items-center rounded-xl " +
                (n.read ? "" : "bg-primary/10")
              }
            >
              <DropdownMenuItem
                className="min-w-0 flex-1 gap-3 py-3"
                onSelect={() => void visit(n)}
              >
                <Icon />
                <span className="grid min-w-0 gap-1">
                  <strong>{t(title)}</strong>
                  <span className="truncate text-xs text-muted-foreground">
                    {n.title && `${n.title} · `}
                    {when(n)}
                  </span>
                  <span className="text-xs font-semibold">{t(cta)}</span>
                </span>
              </DropdownMenuItem>
              {!n.read && (
                <DropdownMenuItem
                  disabled={save.isPending}
                  aria-label={t("Mark as read")}
                  className="size-11 justify-center"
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
