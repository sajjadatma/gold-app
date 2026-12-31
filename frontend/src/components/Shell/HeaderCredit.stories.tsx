import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"
import { expect } from "storybook/test"
import { HeaderCredit } from "./HeaderCredit"

function CreditStory(props: {
  kie?: boolean
  value?: number
  loading?: boolean
}) {
  const root = createRootRoute({ component: Outlet })
  const index = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => <HeaderCredit {...props} />,
  })
  const credits = createRoute({
    getParentRoute: () => root,
    path: "/credits",
    component: () => null,
  })
  return (
    <RouterProvider
      router={createRouter({
        history: createMemoryHistory({ initialEntries: ["/"] }),
        routeTree: root.addChildren([index, credits]),
      })}
    />
  )
}
const meta = { component: CreditStory } satisfies Meta<typeof CreditStory>
export default meta
type Story = StoryObj<typeof meta>
export const Available: Story = { args: { value: 128 } }
export const KieEmpty: Story = {
  args: { kie: true, value: 0 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link")).toHaveAccessibleName(
      /زر [0۰]/,
    )
  },
}
export const Empty: Story = { args: { value: 0 } }
export const Loading: Story = { args: { loading: true } }
export const Unavailable: Story = {
  args: {},
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link")).toHaveAccessibleName(
      /unavailable|در دسترس نیست/i,
    )
  },
}

export const LargeBalance: Story = {
  args: { value: 123456789.5, kie: true },
  play: async ({ canvas }) => {
    const link = await canvas.findByRole("link")
    await expect(link).toHaveAccessibleName(/زر .*([5۵])/)
  },
}
