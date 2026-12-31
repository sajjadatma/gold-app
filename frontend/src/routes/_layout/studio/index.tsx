import { createFileRoute } from "@tanstack/react-router"
import { StudioWorkspace } from "@/components/Studio/StudioWorkspace"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle } from "@/i18n"
export const Route = createFileRoute("/_layout/studio/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { product?: string; source?: string; plan?: string } => ({
    plan: typeof search.plan === "string" ? search.plan : undefined,
    product: typeof search.product === "string" ? search.product : undefined,
    source: typeof search.source === "string" ? search.source : undefined,
  }),
  component: StudioPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Studio - Jewelry Brand Studio",
          "استودیو - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function StudioPage() {
  const search = Route.useSearch()
  const { brand } = useBrand()
  return <StudioWorkspace key={brand?.id} search={search} />
}
