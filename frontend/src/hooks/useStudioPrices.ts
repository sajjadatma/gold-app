import { useQuery } from "@tanstack/react-query"
import { GenerationsService } from "@/client"
export function useStudioPrices(brandId?: string) {
  return useQuery({
    queryKey: ["studio-price", brandId],
    refetchInterval: 30000,
    staleTime: 10000,
    enabled: Boolean(brandId),
    queryFn: async () =>
      (
        await GenerationsService.studioPricing({
          path: { brand_id: brandId ?? "" },
        })
      ).data,
  })
}
