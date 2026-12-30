import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { ImagesService } from "@/client"

export function usePhotoCheck(brand?: string, image?: string | null) {
  const [accepted, setAccepted] = useState("")
  const [requested, setRequested] = useState("")
  const cache = useQueryClient()
  const path = { brand_id: brand ?? "", image_id: image ?? "" }
  const queryKey = ["photo-check", brand, image]
  const query = useQuery({
    queryKey,
    enabled: !!brand && !!image,
    staleTime: 30000,
    retry: 1,
    refetchInterval: (q) =>
      q.state.data?.analysis_status === "processing" ? 2500 : false,
    queryFn: async () => (await ImagesService.checkPhoto({ path })).data,
  })
  const analysis = useMutation({
    mutationFn: async (source: typeof path) =>
      (await ImagesService.analyzePhoto({ path: source })).data,
    retry: false,
    onSuccess: async (data, source) => {
      const key = ["photo-check", source.brand_id, source.image_id]
      await cache.cancelQueries({ queryKey: key })
      cache.setQueryData(key, data)
    },
    onError: (_, source) =>
      void cache.invalidateQueries({
        queryKey: ["photo-check", source.brand_id, source.image_id],
      }),
  })
  const same =
    analysis.variables?.image_id === image &&
    analysis.variables?.brand_id === brand
  const busy =
    (same && analysis.isPending) || query.data?.analysis_status === "processing"
  const report = query.data
  const key = [brand, image, report?.score ?? "local"].join("/")
  const warning =
    !!report &&
    (report.score != null
      ? report.score < 70
      : report.warnings.length > 0 || report.readiness < 70) &&
    accepted !== key
  return {
    ready: !!report && !query.isError && !busy,
    warning,
    requested: requested === key,
    request: () => setRequested(key),
    props: {
      report,
      busy,
      analyze: () => analysis.mutate(path),
      analysisError: same && analysis.isError,
      failed: query.isError,
      accepted: accepted === key,
      accept: () => setAccepted(key),
      retry: () => void query.refetch(),
    },
  }
}
