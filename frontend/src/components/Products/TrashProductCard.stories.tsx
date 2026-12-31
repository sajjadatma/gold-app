import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { expect, fn, screen } from "storybook/test"
import type { ProductCatalogItem } from "@/client"
import { TrashProductCard } from "./TrashProductCard"

const item: ProductCatalogItem = {
  id: "1e6f2a4c-0000-4000-8000-000000000001",
  name: "انگشتر نمونه",
  sku: "ZN-000123",
  price_amount: null,
  price_currency: null,
  weight_grams: null,
  category: "ring",
  status: "deleted",
  readiness: "missing_image",
  image_count: 0,
  generated_count: 0,
  primary_image: null,
  deleted_at: new Date().toISOString(),
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-29T10:00:00Z",
}
function CardStory({ restoring = false }: { restoring?: boolean }) {
  const root = createRootRoute()
  const route = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => (
      <TrashProductCard
        item={item}
        brandId="00000000-0000-4000-8000-0000000000aa"
        onRestore={fn()}
        onDelete={fn()}
        pending={restoring}
        restoring={restoring}
      />
    ),
  })
  return (
    <RouterProvider
      router={createRouter({
        history: createMemoryHistory({ initialEntries: ["/"] }),
        routeTree: root.addChildren([route]),
      })}
    />
  )
}
const meta = {
  component: CardStory,
  title: "Products/TrashProductCard",
} satisfies Meta<typeof CardStory>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  globals: { language: "fa" },
  play: async () => {
    await expect(
      await screen.findByRole("button", { name: "بازیابی" }),
    ).toBeVisible()
    await expect(
      screen.getByRole("button", { name: "حذف دائمی" }),
    ).toBeVisible()
  },
}
export const Restoring: Story = { args: { restoring: true } }

export const Narrow: Story = {
  globals: { language: "en", theme: "dark" },
  decorators: [
    (Story) => (
      <div className="max-w-72">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: "Delete permanently" }),
    ).toBeVisible()
    const card = canvas.getByRole("article")
    await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth + 1)
  },
}
