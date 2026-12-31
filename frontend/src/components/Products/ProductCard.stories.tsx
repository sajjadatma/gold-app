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
import { ProductCard } from "./ProductCard"

// Minimal router so TanStack <Link> elements inside ProductCard can render.
// Each render builds its own router holding the card in the index route.
function makeCardRouter(
  brandId: string,
  item: ProductCatalogItem,
  single = false,
) {
  const storyRoot = createRootRoute({ component: Outlet })
  return createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: storyRoot.addChildren([
      createRoute({
        getParentRoute: () => storyRoot,
        path: "/",
        component: () => (
          <div
            className={
              single
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                : "max-w-xs"
            }
          >
            <ProductCard brandId={brandId} item={item} />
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

function CardWithRouter({
  brandId,
  item,
  single,
}: {
  brandId: string
  item: ProductCatalogItem
  single?: boolean
}) {
  return <RouterProvider router={makeCardRouter(brandId, item, single)} />
}

const baseItem: ProductCatalogItem = {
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
  component: CardWithRouter,
  tags: ["ai-generated"],
} satisfies Meta<typeof CardWithRouter>

export default meta
type Story = StoryObj<typeof meta>

export const ReadyToGenerate: Story = {
  args: { brandId: "00000000-0000-4000-8000-0000000000aa", item: baseItem },
}

export const MissingImage: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item: {
      ...baseItem,
      name: "Luna Pendant",
      sku: null,
      category: "pendant",
      readiness: "missing_image",
      image_count: 0,
    },
  },
}

export const Processing: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item: { ...baseItem, name: "Halo Ring", readiness: "processing" },
  },
}

export const NeedsReview: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item: {
      ...baseItem,
      name: "Emerald Set",
      category: "set",
      readiness: "review_required",
    },
  },
}

export const Approved: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item: {
      ...baseItem,
      name: "Pearl Necklace",
      category: "necklace",
      readiness: "approved",
    },
  },
}

export const Archived: Story = {
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    item: {
      ...baseItem,
      name: "Old Ring",
      status: "archived",
      readiness: "ready",
    },
  },
}

export const SingleResult: Story = {
  args: { ...ReadyToGenerate.args, single: true },
}

export const Deleted: Story = {
  args: {
    ...Archived.args,
    item: { ...Archived.args!.item!, status: "deleted" },
  },
}

export const LongName: Story = {
  args: {
    brandId: "sample",
    single: true,
    item: {
      ...baseItem,
      name: "دستبند طلای زرد نگین‌دار با قفل مخفی و زنجیر قابل تنظیم",
    },
  },
}
