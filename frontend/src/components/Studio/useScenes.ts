import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { GenerationsService, type StudioChange } from "@/client"
import useAuth from "@/hooks/useAuth"
export function useScenes(brandId?: string) {
  const { user } = useAuth()
  const cache = useQueryClient()
  const queryKey = ["studio-scenes", user?.id, brandId]
  const path = { brand_id: brandId ?? "" }
  const prefs = useQuery({
    queryKey,
    enabled: !!brandId && !!user,
    queryFn: async () =>
      (await GenerationsService.studioPreferences({ path })).data,
  })
  const save = useMutation({
    mutationFn: async (body: StudioChange) =>
      (await GenerationsService.updateStudioPreferences({ path, body })).data,
    onSuccess: (data) => cache.setQueryData(queryKey, data),
  })
  return { prefs, save }
}
