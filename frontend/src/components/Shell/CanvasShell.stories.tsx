import type { Meta, StoryObj } from "@storybook/react-vite"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"
import { BrandProvider } from "@/hooks/useBrand"
import { CanvasShell } from "./CanvasShell"

function ShellStory() {
  const query = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  query.setQueryData(["brands"], { data: [], count: 0 })
  query.setQueryData(["currentUser"], null)
  const root = createRootRoute({ component: Outlet })
  const index = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: CanvasShell,
  })
  return (
    <QueryClientProvider client={query}>
      <BrandProvider>
        <RouterProvider
          router={createRouter({ routeTree: root.addChildren([index]) })}
        />
      </BrandProvider>
    </QueryClientProvider>
  )
}
const meta = { component: ShellStory } satisfies Meta<typeof ShellStory>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
