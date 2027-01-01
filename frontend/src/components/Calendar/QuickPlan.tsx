import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarPlus, Gem, Images, Lightbulb, Upload } from "lucide-react"
import { useRef, useState } from "react"
import {
  ContentService,
  LibraryService,
  type PlannerFields,
  type PlannerPublic,
  ZarnegarService,
} from "@/client"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { ProductImage } from "@/components/Products/ProductImage"
import { ProductPickerDialog } from "@/components/Studio/ProductPickerDialog"
import { Button } from "@/components/ui/button"
import { DateCalendar } from "@/components/ui/date-calendar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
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
import { tehranToday } from "@/lib/tehranDate"
import { uploadBrandImage } from "@/lib/uploadProductPhoto"
import { handleError } from "@/utils"
import { patch, useResume } from "./workflow"

type Source = Pick<
  PlannerFields,
  "product_id" | "source_image_id" | "draft_id" | "asset_id"
>
export function AddPlan({ source, title }: { source: Source; title: string }) {
  const [open, set] = useState(false)
  const { t } = useI18n()
  return (
    <>
      <Button variant="outline" onClick={() => set(true)}>
        <CalendarPlus />
        {t("Add to calendar")}
      </Button>
      {open && (
        <QuickPlan
          source={source}
          title={title}
          day={tehranToday()}
          close={() => set(false)}
        />
      )}
    </>
  )
}

export function QuickPlan({
  entry,
  initialKind = "post",
  source,
  title,
  day,
  close,
}: {
  entry?: PlannerPublic
  initialKind?: "post" | "story"
  source?: Source
  title?: string
  day: string
  close: (savedDay?: string) => void
}) {
  const { brand } = useBrand()
  const brand_id = brand?.id ?? ""
  const { t, calendar, language, formatDate } = useI18n()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const cache = useQueryClient()
  const [name, setName] = useState(entry?.title ?? title?.slice(0, 160) ?? "")
  const typed = useRef(false)
  const [date, setDate] = useState(day)
  const [time, setTime] = useState(entry?.planned_time?.slice(0, 5) ?? "")
  const [kind, setKind] = useState(entry?.kind ?? initialKind)
  const [picked, pick] = useState<Source>(source ?? {})
  const [panel, set] = useState("")
  const file = useRef<HTMLInputElement>(null)
  const resume = useResume(brand_id)
  function select(value: Source, label: string) {
    pick(value)
    if (!entry && (!typed.current || !name.trim())) setName(label.slice(0, 160))
    set("")
  }
  const upload = useMutation({
    mutationFn: async (f: File) => {
      const result = await uploadBrandImage(brand_id, f, () => {})
      if (!result.ok) throw new Error(result.error)
      void cache.invalidateQueries({ queryKey: ["calendar-library", brand_id] })
      select(
        { source_image_id: result.image.id },
        f.name.replace(/\.[^.]+$/, ""),
      )
    },
    onError: () => showErrorToast(t("Upload failed")),
  })
  const library = useQuery({
    queryKey: ["calendar-library", brand_id],
    enabled: panel === "library",
    queryFn: async () =>
      (
        await LibraryService.readAssets({
          path: { brand_id },
          query: { limit: 60 },
        })
      ).data,
  })
  const drafts = useQuery({
    queryKey: ["drafts", brand_id],
    enabled: panel === "library",
    queryFn: async () =>
      (await ContentService.readDrafts({ path: { brand_id } })).data,
  })
  const save = useMutation({
    mutationFn: async (start: boolean) => {
      const body = {
        title: name.trim(),
        day: date,
        planned_time: time || null,
        kind,
        ...picked,
      }
      const saved = entry
        ? await patch(brand_id, entry, body)
        : (
            await ZarnegarService.createPlannerEntry({
              path: { brand_id },
              body,
            })
          ).data
      return { saved, start }
    },
    onSuccess: async ({ saved, start }) => {
      await cache.invalidateQueries({ queryKey: ["planner", brand_id] })
      void cache.invalidateQueries({ queryKey: ["inbox", brand_id] })
      showSuccessToast(t("Plan saved"))
      close(saved.day)
      if (start) resume.mutate(saved)
    },
    onError: handleError.bind(showErrorToast),
  })
  const locked = !!(
    source ||
    entry?.product_id ||
    entry?.source_image_id ||
    entry?.generation_id ||
    entry?.asset_id ||
    entry?.draft_id
  )
  const busy = !brand || save.isPending || upload.isPending
  const choices = [
    {
      label: "Idea",
      icon: Lightbulb,
      active: !Object.keys(picked).length,
      run: () => select({}, ""),
    },
    {
      label: "Product",
      icon: Gem,
      active: picked.product_id,
      run: () => set("product"),
    },
    {
      label: "Upload photo",
      icon: Upload,
      active: picked.source_image_id,
      run: () => file.current?.click(),
    },
    {
      label: "Library",
      icon: Images,
      active: picked.asset_id || picked.draft_id,
      run: () => set("library"),
    },
  ]
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) close()
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t(entry ? "Edit plan" : "Add plan")}</DialogTitle>
        </DialogHeader>
        <div className="flex gap-2">
          {(["post", "story"] as const).map((k) => (
            <Button
              className="flex-1"
              key={k}
              variant={kind === k ? "secondary" : "outline"}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              {t(k === "post" ? "Post" : "Story")}
            </Button>
          ))}
        </div>
        {!locked && (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {choices.map(({ label, icon: Icon, active, run }) => (
                <Button
                  key={label}
                  disabled={busy}
                  aria-pressed={!!active}
                  className="h-auto flex-col rounded-2xl px-1 py-3 text-xs"
                  variant={active ? "secondary" : "outline"}
                  onClick={run}
                >
                  <Icon />
                  {t(label)}
                </Button>
              ))}
            </div>
            <input
              ref={file}
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) upload.mutate(f)
                e.target.value = ""
              }}
            />
            {upload.isPending && <p role="status">{t("Uploading...")}</p>}
            <ProductPickerDialog
              open={panel === "product"}
              onOpenChange={(v) => !v && set("")}
              onPick={(id, label) => select({ product_id: id }, label)}
            />
            {panel === "library" && (
              <div className="grid gap-2">
                <Select
                  value={picked.draft_id ?? ""}
                  onValueChange={(id) =>
                    select(
                      { draft_id: id },
                      drafts.data?.data.find((d) => d.id === id)?.caption ||
                        t("Content draft"),
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("Content draft")} />
                  </SelectTrigger>
                  <SelectContent>
                    {drafts.data?.data.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.caption.slice(0, 48) || formatDate(d.created_at)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {library.isPending
                  ? t("Loading...")
                  : library.isError
                    ? t("Could not load plans")
                    : !library.data.data.length
                      ? t("No images yet")
                      : null}
                <div className="grid max-h-48 grid-cols-4 gap-1 overflow-auto">
                  {library.data?.data.map((a) => (
                    <button
                      key={a.id}
                      aria-label={`${t(a.kind === "original" ? "Source photo" : "Final image")} · ${formatDate(a.created_at, { dateStyle: "short", timeStyle: "short" })}`}
                      type="button"
                      className="aspect-square cursor-pointer overflow-hidden rounded-xl bg-muted"
                      onClick={() =>
                        select(
                          a.kind === "original"
                            ? { source_image_id: a.id }
                            : { asset_id: a.id },
                          t(
                            a.kind === "original"
                              ? "Source photo"
                              : "Final image",
                          ),
                        )
                      }
                    >
                      {a.kind === "original" ? (
                        <ProductImage brandId={brand_id} imageId={a.id} />
                      ) : (
                        <GeneratedImage brandId={brand_id} assetId={a.id} />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <label htmlFor="planner-title" className="grid gap-2 text-sm">
          {t("Title")}
          <Input
            id="planner-title"
            value={name}
            maxLength={160}
            onChange={(e) => {
              typed.current = true
              setName(e.target.value)
            }}
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="grow"
            onClick={() => set(panel === "date" ? "" : "date")}
          >
            {formatDate(`${date}T12:00:00Z`, { dateStyle: "medium" })}
          </Button>
          <Button variant="ghost" onClick={() => setTime(time ? "" : "12:00")}>
            {t(time ? "Remove time" : "Set a time (optional)")}
          </Button>
          {time && (
            <TimePicker id="planner-time" value={time} onChange={setTime} />
          )}
        </div>
        {panel === "date" && (
          <DateCalendar
            value={date}
            language={language}
            calendar={calendar}
            onChange={(iso) => {
              setDate(iso)
              set("")
            }}
          />
        )}
        <div className="grid gap-2 border-t pt-4 sm:grid-cols-2">
          {[false, true].map((start) => (
            <Button
              className="flex-1"
              key={String(start)}
              variant={start ? "outline" : "default"}
              disabled={busy || !name.trim()}
              onClick={() => save.mutate(start)}
            >
              {t(start ? "Save and start" : "Save")}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
