import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"

import type { ProductPublic } from "@/client"
import { SelectedProductCard } from "./SelectedProductCard"

// Minimal router so TanStack <Link> elements inside the card can render.
function makeCardRouter(brandId: string, product: ProductPublic) {
  const storyRoot = createRootRoute({ component: Outlet })
  return createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: storyRoot.addChildren([
      createRoute({
        getParentRoute: () => storyRoot,
        path: "/",
        component: () => (
          <div className="max-w-xl">
            <SelectedProductCard
              brandId={brandId}
              product={product}
              onChange={() => {}}
              onClear={() => {}}
            />
          </div>
        ),
      }),
      createRoute({
        getParentRoute: () => storyRoot,
        path: "/products/$id",
        component: () => null,
      }),
    ]),
  })
}

function CardWithRouter({
  brandId,
  product,
}: {
  brandId: string
  product: ProductPublic
}) {
  return <RouterProvider router={makeCardRouter(brandId, product)} />
}

const product: ProductPublic = {
  id: "1e6f2a4c-0000-4000-8000-000000000001",
  brand_id: "00000000-0000-4000-8000-0000000000aa",
  name: "Aurora Ring",
  sku: "ZN-000123",
  category: "ring",
  metal_type: null,
  metal_color: "gold",
  stone_type: null,
  description: null,
  integrity_notes: null,
  price_amount: "1250000",
  price_currency: "IRT",
  weight_grams: "3.125",
  metal_purity: "18K",
  size: "54",
  status: "active",
  images: [
    {
      id: "2b6f2a4c-0000-4000-8000-000000000002",
      content_type: "image/png",
      width: 900,
      height: 1200,
      is_primary: true,
      retired: false,
      created_at: "2026-12-01T10:00:00Z",
    },
  ],
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
}

const meta = {
  component: CardWithRouter,
} satisfies Meta<typeof CardWithRouter>

export default meta
type Story = StoryObj<typeof meta>

export const WithSpecifications: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    product,
  },
}

export const WithoutSku: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    product: { ...product, sku: null, weight_grams: null },
  },
}
