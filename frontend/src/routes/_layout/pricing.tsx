import { createFileRoute } from "@tanstack/react-router"
import { PricingPage } from "@/components/Pricing/QuickPricing"

export const Route = createFileRoute("/_layout/pricing")({
  validateSearch: (search: Record<string, unknown>): { product?: string } => ({
    product: typeof search.product === "string" ? search.product : undefined,
  }),
  head: () => ({ meta: [{ title: "استعلام سریع طلا" }] }),
  component: PricingRoute,
})
function PricingRoute() {
  const { product } = Route.useSearch()
  return <PricingPage productId={product} />
}
