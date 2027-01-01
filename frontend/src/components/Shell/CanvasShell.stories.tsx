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
import { expect, waitFor } from "storybook/test"
import { PricingPage } from "@/components/Pricing/QuickPricing"
import { BrandProvider } from "@/hooks/useBrand"
import { CanvasShell } from "./CanvasShell"

function ShellStory({ working = false }: { working?: boolean }) {
  const query = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  query.setQueryData(["brands"], { data: [], count: 0 })
  if (working) {
    query.setQueryData(["brands"], {
      data: [{ id: "brand", name: "زرگر", role: "owner" }],
      count: 1,
    })
    query.setQueryData(["pricing-settings", "brand"], {
      purity: "750",
      fee_type: "percentage",
      fee: "0",
      profit: "0",
      tax: "0",
      deduction_type: "fixed",
      deduction: "0",
      minutes: 10,
      purchases: {},
    })
    query.setQueryData(["gold-rate", "brand"], null)
    query.setQueryData(["watch-generations", "brand"], ["active"])
    query.setQueryData(["generation", "brand", "active"], {
      status: "processing",
    })
  }
  query.setQueryData(["currentUser"], null)
  const root = createRootRoute({ component: Outlet })
  const index = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: CanvasShell,
  })
  const pricing = createRoute({
    getParentRoute: () => root,
    path: "/pricing",
    component: () => <PricingPage />,
  })
  return (
    <QueryClientProvider client={query}>
      <BrandProvider>
        <RouterProvider
          router={createRouter({
            history: createMemoryHistory({ initialEntries: ["/"] }),
            routeTree: root.addChildren([index, pricing]),
          })}
        />
      </BrandProvider>
    </QueryClientProvider>
  )
}
const meta = { component: ShellStory } satisfies Meta<typeof ShellStory>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Wide: Story = {
  parameters: { layout: "fullscreen" },
  play: async ({ canvasElement }) => {
    const content = await waitFor(() => {
      const node = canvasElement.querySelector("[data-app-content]")
      if (!node) throw new Error("Missing workspace")
      return node
    })
    const main = content.parentElement!
    const style = getComputedStyle(main)
    await expect(content.clientWidth).toBeCloseTo(
      main.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight),
      0,
    )
  },
}

export const Processing: Story = { args: { working: true } }

export const SkipNavigation: Story = {
  parameters: { layout: "fullscreen" },
  play: async ({ canvas, userEvent }) => {
    const skip = await canvas.findByRole("link", {
      name: /رفتن به محتوای اصلی|Skip to content/,
    })
    await userEvent.tab()
    await expect(skip).toHaveFocus()
    await expect(skip).toHaveAttribute("href", "#workspace")
  },
}

export const QuickPricing: Story = {
  args: { working: true },
  play: async ({ canvas, userEvent }) => {
    const trigger = await canvas.findByRole("link", { name: "استعلام سریع" })
    await userEvent.click(trigger)
    await userEvent.click(await canvas.findByText("تعویض"))
    await expect(canvas.getAllByLabelText("وزن کل (گرم)")).toHaveLength(2)
    await expect(canvas.getByText("کپی قیمت")).toBeDisabled()
    await expect(canvas.queryByRole("dialog")).toBeNull()
  },
}
