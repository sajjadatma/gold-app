import type { Meta, StoryObj } from "@storybook/react-vite"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { useState } from "react"
import { expect, screen, waitFor } from "storybook/test"
import { BrandProvider } from "@/hooks/useBrand"
import { ProductTrashPage } from "@/routes/_layout/products/trash"

const brandId = "00000000-0000-4000-8000-0000000000aa"
const item = {
  id: "1e6f2a4c-0000-4000-8000-000000000001",
  name: "انگشتر نمونه",
  sku: "ZN-000123",
  category: "ring",
  status: "deleted",
  readiness: "missing_image",
  image_count: 0,
  generated_count: 0,
  primary_image: null,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
}

function TrashStory({ populated }: { populated: boolean }) {
  const [query] = useState(() => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, retry: false } },
    })
    client.setQueryData(["brands"], {
      data: [{ id: brandId, name: "برند نمونه" }],
      count: 1,
    })
    client.setQueryData(["product-catalog", brandId, "trash", 1], {
      data: populated ? [item] : [],
      count: populated ? 1 : 0,
      page: 1,
      page_size: 24,
    })
    return client
  })
  const [router] = useState(() => {
    const root = createRootRoute()
    const trash = createRoute({
      getParentRoute: () => root,
      path: "/products/trash",
      component: ProductTrashPage,
    })
    return createRouter({
      routeTree: root.addChildren([trash]),
      history: createMemoryHistory({ initialEntries: ["/products/trash"] }),
    })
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
  component: TrashStory,
  title: "Products/ProductTrash",
} satisfies Meta<typeof TrashStory>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { populated: false },
  play: async () => {
    await waitFor(() =>
      expect(screen.getByText("سطل زباله خالی است")).toBeVisible(),
    )
  },
}

export const WithDeletedProduct: Story = {
  args: { populated: true },
  play: async ({ userEvent }) => {
    await waitFor(() => expect(screen.getByText("انگشتر نمونه")).toBeVisible())
    await userEvent.click(screen.getByRole("button", { name: "حذف دائمی" }))
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible())
    await expect(screen.getByText(/قابل بازیابی نیستند/)).toBeVisible()
    await userEvent.click(screen.getByRole("button", { name: "انصراف" }))
  },
}
