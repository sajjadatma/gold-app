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
import { expect, fn, screen, waitFor } from "storybook/test"
import { BrandProvider } from "@/hooks/useBrand"
import { ContentDrafts, LibraryImages } from "@/routes/_layout/content"

const brandId = "00000000-0000-4000-8000-0000000000aa"
function LibraryImagesStory({
  filtered,
  onFilters,
  drafts = false,
}: {
  filtered: boolean
  onFilters: ReturnType<typeof fn>
  drafts?: boolean
}) {
  const [query] = useState(() => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, retry: false } },
    })
    client.setQueryData(["brands"], {
      data: [{ id: brandId, name: "برند نمونه" }],
      count: 1,
    })
    client.setQueryData(
      [
        "library",
        brandId,
        { kind: filtered ? "generated" : "all", association: "all" },
      ],
      { data: [], count: 0 },
    )
    client.setQueryData(["drafts", brandId], { data: [], count: 0 })
    client.setQueryData(["products", brandId], { data: [], count: 0 })
    return client
  })
  const [router] = useState(() => {
    const root = createRootRoute()
    const index = createRoute({
      getParentRoute: () => root,
      path: "/",
      component: () =>
        drafts ? (
          <ContentDrafts />
        ) : (
          <LibraryImages
            filters={{
              kind: filtered ? "generated" : "all",
              association: "all",
            }}
            onFilters={onFilters}
          />
        ),
    })
    return createRouter({
      routeTree: root.addChildren([index]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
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
  component: LibraryImagesStory,
  args: { filtered: false, onFilters: fn() },
} satisfies Meta<typeof LibraryImagesStory>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {
  play: async () => {
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "همه تصاویر" }),
      ).toHaveAttribute("aria-pressed", "true"),
    )
  },
}
export const FilteredEmpty: Story = {
  args: { filtered: true },
  play: async ({ userEvent, args }) => {
    await waitFor(() =>
      expect(screen.getByText("تصویری با این فیلترها پیدا نشد")).toBeVisible(),
    )
    await expect(
      screen.getByRole("button", { name: "همه تصاویر" }),
    ).toHaveAttribute("aria-pressed", "false")
    await userEvent.click(
      screen.getByRole("button", { name: "نمایش همهٔ تصاویر" }),
    )
    await expect(args.onFilters).toHaveBeenCalledWith({
      kind: "all",
      association: "all",
    })
  },
}
export const EmptyDrafts: Story = {
  args: { drafts: true },
  play: async () => {
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: /استودیو|Studio/ }),
      ).toBeVisible(),
    )
  },
}
