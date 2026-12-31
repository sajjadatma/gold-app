import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"

import type { ProductCatalogItem } from "@/client"
import { ProductListRow } from "@/components/Products/ProductCard"

// Minimal router so TanStack <Link> elements inside the row can render.
function makeRowRouter(brandId: string, item: ProductCatalogItem) {
  const storyRoot = createRootRoute({ component: Outlet })
  return createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: storyRoot.addChildren([
      createRoute({
        getParentRoute: () => storyRoot,
        path: "/",
        component: () => (
          <div className="max-w-3xl">
            <ProductListRow brandId={brandId} item={item} />
          </div>
        ),
      }),
      createRoute({
        getParentRoute: () => storyRoot,
        path: "/products/$id",
        component: () => null,
      }),
      createRoute({
        getParentRoute: () => storyRoot,
        path: "/studio",
        component: () => null,
      }),
    ]),
  })
}

function RowWithRouter({
  brandId,
  item,
}: {
  brandId: string
  item: ProductCatalogItem
}) {
  return <RouterProvider router={makeRowRouter(brandId, item)} />
}

const item: ProductCatalogItem = {
  id: "1e6f2a4c-0000-4000-8000-000000000001",
  name: "Aurora Ring",
  sku: "ZN-000123",
  category: "ring",
  price_amount: "1250000",
  price_currency: "IRT",
  weight_grams: "3.125",
  status: "active",
  readiness: "ready",
  image_count: 2,
  generated_count: 3,
  primary_image: null,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
}

const meta = {
  component: RowWithRouter,
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof RowWithRouter>

export default meta
type Story = StoryObj<typeof meta>

export const ActiveRow: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item,
  },
}

export const ArchivedRow: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item: { ...item, status: "archived", name: "Luna Pendant" },
  },
}
