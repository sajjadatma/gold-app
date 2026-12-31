import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useLocation, useNavigate } from "@tanstack/react-router"
import {
  ContentService,
  type PlannerPublic,
  type PlannerUpdate,
  ZarnegarService,
} from "@/client"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"

export function planSearch(raw: Record<string, unknown>): { plan?: string } {
  return typeof raw.plan === "string" ? { plan: raw.plan } : {}
}
export function usePlan() {
  const { brand } = useBrand()
  const id = useLocation({ select: (l) => planSearch(l.search).plan })
  const brand_id = brand?.id ?? ""
  const key = ["planner", brand_id, id]
  const client = useQueryClient()
  const query = useQuery({
    queryKey: key,
    enabled: !!id && !!brand_id,
    queryFn: async () =>
      (await ZarnegarService.readPlan({ path: { brand_id, entry_id: id! } }))
        .data,
    retry: false,
  })
  const { showErrorToast } = useCustomToast()
  const update = useMutation({
    mutationFn: (fields: Partial<PlannerUpdate>) =>
      patch(brand_id, query.data!, fields),
    onSuccess: (data) => {
      client.setQueryData(key, data)
      if (data.published_at)
        void client.invalidateQueries({ queryKey: ["inbox", brand_id] })
    },
    onError: handleError.bind(showErrorToast),
  })
  return {
    id,
    loading: query.isPending,
    entry: query.data,
    update,
    search: id ? { plan: id } : {},
    link: id ? { planner_id: id, planner_version: query.data?.version } : {},
  }
}
export async function patch(
  brand_id: string,
  e: PlannerPublic,
  fields: Partial<PlannerUpdate>,
) {
  return (
    await ZarnegarService.updatePlannerEntry({
      path: { brand_id, entry_id: e.id },
      body: { version: e.version, day: e.day, title: e.title, ...fields },
    })
  ).data
}

export function useResume(brand_id: string) {
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()
  const cache = useQueryClient()
  return useMutation({
    mutationFn: async (e: PlannerPublic) => {
      const search = { plan: e.id }
      if (e.draft_id)
        return navigate({
          to: "/content/$id",
          params: { id: e.draft_id },
          hash: e.ready && !e.published_at ? "output" : "",
          search,
        })
      if (e.generation_id && !e.asset_id)
        return navigate({
          to: "/studio/generations/$id",
          params: { id: e.generation_id },
          search,
        })
      if (e.asset_id) {
        const { data } = await ContentService.createDraft({
          path: { brand_id },
          body: {
            generated_asset_id: e.asset_id,
            planner_id: e.id,
            planner_version: e.version,
          },
        })
        await cache.invalidateQueries({ queryKey: ["planner", brand_id] })
        return navigate({ to: "/content/$id", params: { id: data.id }, search })
      }
      return navigate({
        to: "/studio",
        search: {
          ...search,
          product: e.product_id ?? undefined,
          source: e.source_image_id ?? undefined,
        },
      })
    },
    onError: handleError.bind(showErrorToast),
  })
}
