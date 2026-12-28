import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router"
import { type ReactNode, useState } from "react"
import { BrandProvider } from "@/hooks/useBrand"

export const sampleUser = {
  id: "example",
  email: "example@example.com",
  full_name: "نگار رضایی",
  is_active: true,
}
export function Fixture({
  children,
  empty = false,
}: {
  children: ReactNode
  empty?: boolean
}) {
  const [query] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { staleTime: Infinity, retry: false, enabled: false },
      },
    })
    const brands = empty
      ? []
      : [
          { id: "sample", name: "زرنگار" },
          { id: "second", name: "Atelier" },
        ]
    client.setQueryData(["brands"], { data: brands, count: brands.length })
    client.setQueryData(["currentUser"], sampleUser)
    for (const key of [
      "products",
      "dashboard-generations",
      "drafts",
      "library-standalone",
      "generations",
    ]) {
      client.setQueryData([key, "sample"], { data: [], count: 0 })
    }
    return client
  })
  const [router] = useState(() =>
    createRouter({
      history: createMemoryHistory({ initialEntries: ["/"] }),
      routeTree: createRootRoute(),
    }),
  )
  return (
    <QueryClientProvider client={query}>
      <BrandProvider>
        <RouterContextProvider router={router}>
          {children}
        </RouterContextProvider>
      </BrandProvider>
    </QueryClientProvider>
  )
}
