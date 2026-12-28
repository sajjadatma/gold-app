import type { Meta, StoryObj } from "@storybook/react-vite"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"
import { fn } from "storybook/test"
import { BrandProvider } from "@/hooks/useBrand"
import { GlassSidebar } from "./GlassSidebar"

function SidebarStory({ collapsed = false }: { collapsed?: boolean }) {
  const query = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  query.setQueryData(["brands"], { data: [], count: 0 })
  query.setQueryData(["currentUser"], null)
  const root = createRootRoute({ component: Outlet })
  const index = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => (
      <GlassSidebar collapsed={collapsed} onToggleCollapse={fn()} />
    ),
  })
  const router = createRouter({ routeTree: root.addChildren([index]) })
  return (
    <QueryClientProvider client={query}>
      <BrandProvider>
        <RouterProvider router={router} />
      </BrandProvider>
    </QueryClientProvider>
  )
}
const meta = {
  component: SidebarStory,
  parameters: { viewport: { defaultViewport: "desktop" } },
} satisfies Meta<typeof SidebarStory>
export default meta
type Story = StoryObj<typeof meta>
export const Expanded: Story = { args: { collapsed: false } }
export const Collapsed: Story = { args: { collapsed: true } }
