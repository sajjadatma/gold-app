import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { LibraryNavigation } from "./LibraryNavigation"

const meta = {
  component: LibraryNavigation,
  args: { value: "images", onChange: fn() },
} satisfies Meta<typeof LibraryNavigation>
export default meta
type Story = StoryObj<typeof meta>
export const Images: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole("button", { name: /Images|تصاویر/ }),
    ).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(canvas.getByRole("button", { name: /Content|محتوا/ }))
    await expect(args.onChange).toHaveBeenCalledWith("content")
  },
}
export const Content: Story = { args: { value: "content" } }
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    const controls = canvasElement.querySelector("fieldset")
    await expect(controls).toBeVisible()
    await expect(controls!.scrollWidth).toBeLessThanOrEqual(
      controls!.clientWidth,
    )
  },
}

export const Keyboard: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole("button", { pressed: false })
    button.focus()
    await userEvent.keyboard("{Enter}")
    await expect(args.onChange).toHaveBeenCalledWith("content")
  },
}
