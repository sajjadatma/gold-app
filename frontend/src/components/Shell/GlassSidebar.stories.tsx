import type { Meta, StoryObj } from "@storybook/react-vite"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"
import { useState } from "react"
import { expect } from "storybook/test"
import { BrandProvider } from "@/hooks/useBrand"
import { GlassSidebar } from "./GlassSidebar"

function InteractiveSidebar({
  initialCollapsed,
  inDrawer = false,
}: {
  initialCollapsed: boolean
  inDrawer?: boolean
}) {
  const [compact, setCompact] = useState(initialCollapsed)
  return (
    <GlassSidebar
      collapsed={compact}
      inDrawer={inDrawer}
      onToggleCollapse={() => setCompact(!compact)}
    />
  )
}

function SidebarStory({
  collapsed = false,
  inDrawer = false,
}: {
  collapsed?: boolean
  inDrawer?: boolean
}) {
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
      <InteractiveSidebar initialCollapsed={collapsed} inDrawer={inDrawer} />
    ),
  })
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: root.addChildren([index]),
  })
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
export const MobileDrawer: Story = {
  args: { inDrawer: true },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { name: /Brand models|مدل‌های برند/ }),
    ).toBeVisible()
    await expect(
      canvas.getByRole("link", { name: /Brand Profile|هویت برند/ }),
    ).toBeVisible()
  },
}

export const Toggle: Story = {
  parameters: { layout: "fullscreen" },
  play: async ({ canvas, userEvent }) => {
    const toggle = await canvas.findByRole("button", {
      name: /Toggle sidebar|باز و بسته کردن نوار/,
    })
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute("aria-expanded", "true")
  },
}

export const BrandNavigation: Story = {
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { name: /Brand Profile|هویت برند/ }),
    ).toHaveAttribute("href", "/brand/profile")
    await expect(
      canvas.queryByRole("link", { name: /^Import$|^ورود فایل$/ }),
    ).toBeNull()
    await expect(
      canvas.getByRole("link", { name: /Brand models|مدل‌های برند/ }),
    ).toHaveAttribute("href", "/models")
    await expect(
      canvas.getByRole("link", { name: /Content library|کتابخانهٔ محتوا/ }),
    ).toHaveAttribute("href", "/content")
  },
}

export const VisibleSelection: Story = {
  play: async ({ canvas }) => {
    const home = await canvas.findByRole("link", { name: /Dashboard|داشبورد/ })
    await expect(home).toHaveAttribute("aria-current", "page")
    await expect(home.querySelector(".nav-highlight")).toBeVisible()
  },
}
