import { useQuery } from "@tanstack/react-query"
import { GenerationsService } from "@/client"
export function useStudioPrices(brandId?: string) {
  return useQuery({
    queryKey: ["studio-price", brandId],
    enabled: Boolean(brandId),
    queryFn: async () =>
      (
        await GenerationsService.studioPricing({
          path: { brand_id: brandId ?? "" },
        })
      ).data,
  })
}
