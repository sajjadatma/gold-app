import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { useState } from "react"
import { expect, screen, waitFor } from "storybook/test"
import NewProductPage from "@/routes/_layout/products/new"
import { Fixture } from "../../../.storybook/Fixture"

function NewProductDialog() {
  const [router] = useState(() => {
    const root = createRootRoute()
    const layout = createRoute({ getParentRoute: () => root, id: "_layout" })
    const product = createRoute({
      getParentRoute: () => layout,
      path: "/products/new",
      component: NewProductPage,
    })
    return createRouter({
      routeTree: root.addChildren([layout.addChildren([product])]),
      history: createMemoryHistory({ initialEntries: ["/products/new"] }),
    })
  })
  return (
    <Fixture>
      <RouterProvider router={router} />
    </Fixture>
  )
}

const meta = {
  component: NewProductDialog,
  title: "Products/NewProductDialog",
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof NewProductDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async () => {
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible())
    await expect(
      screen.getByRole("button", { name: /Save product|ذخیره محصول/ }),
    ).toBeDisabled()
  },
}

export const Editing: Story = {
  play: async ({ userEvent }) => {
    const input = await screen.findByRole("textbox", {
      name: /^(Name|نام)$/,
    })
    await userEvent.type(input, "انگشتر نمونه")
    await expect(
      screen.getByRole("button", { name: /Save product|ذخیره محصول/ }),
    ).toBeEnabled()
  },
}
