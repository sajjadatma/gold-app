import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { CalendarDays, Lightbulb } from "lucide-react"
import { useState } from "react"
import { type PlannerSuggestion, ZarnegarService } from "@/client"
import { Calendar } from "@/components/Calendar/Calendar"
import { NoBrand } from "@/components/Common/NoBrand"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/planner")({
  component: PlannerPage,
  validateSearch: (s: Record<string, unknown>): { day?: string } =>
    typeof s.day === "string" ? { day: s.day } : {},
})

function PlannerPage() {
  const { day } = Route.useSearch()
  const { brand } = useBrand()
  return brand ? (
    <Planner key={brand.id + day} brandId={brand.id} />
  ) : (
    <NoBrand />
  )
}

function Planner({ brandId }: { brandId: string }) {
  const { t, formatDate } = useI18n()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const queryClient = useQueryClient()
  const path = { brand_id: brandId }
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["planner", brandId] })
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
  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      <PageHeader
        icon={CalendarDays}
        title={t("Content calendar")}
        subtitle={t("Plan ideas and content in Tehran time. Publish manually.")}
      />
      <div className="grid grid-cols-1 items-start gap-5 @[64rem]:grid-cols-[minmax(0,1fr)_minmax(18rem,26%)]">
        <div className="@container min-w-0">
          <Calendar brandId={brandId} />
        </div>
        <Card className="min-w-0 gap-4 overflow-hidden pt-0">
          <CardHeader className="flex items-center gap-3 bg-secondary/60 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card text-primary">
              <Lightbulb aria-hidden />
            </span>
            <CardTitle className="text-lg">{t("AI content ideas")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-4">
            {suggest.isPending ? (
              <p role="status">{t("Thinking...")}</p>
            ) : suggestions.length === 0 ? (
              <div className="flex flex-col-reverse gap-4">
                <LoadingButton
                  size="sm"
                  className="h-auto min-h-11 w-full whitespace-normal"
                  variant="outline"
                  onClick={() => suggest.mutate()}
                  loading={suggest.isPending}
                >
                  {t("Suggest content for this week")}
                </LoadingButton>
                <span className="text-sm text-muted-foreground">
                  {t(
                    "Editable proposals are saved only when you confirm them.",
                  )}
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className="anim grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border bg-background p-2"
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
                      className="min-h-11 min-w-0"
                      aria-label={t("Title") + " " + (index + 1)}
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
                    <span className="col-span-2 text-sm text-muted-foreground">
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
    </div>
  )
}
