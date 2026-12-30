import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { ImagesService } from "@/client"

export function usePhotoCheck(brand?: string, image?: string | null) {
  const [accepted, setAccepted] = useState("")
  const [requested, setRequested] = useState("")
  const key = brand + "-" + image
  const query = useQuery({
    queryKey: ["photo-check", brand, image],
    enabled: !!brand && !!image,
    staleTime: Infinity,
    retry: 1,
    queryFn: async () =>
      (
        await ImagesService.checkPhoto({
          path: { brand_id: brand!, image_id: image! },
        })
      ).data,
  })
  const warning = !!query.data?.warnings.length && accepted !== key
  return {
    ready: !!query.data && !query.isError,
    warning,
    requested: requested === key,
    request: () => setRequested(key),
    props: {
      report: query.data,
      failed: query.isError,
      accepted: accepted === key,
      accept: () => setAccepted(key),
      retry: () => void query.refetch(),
    },
  }
}
