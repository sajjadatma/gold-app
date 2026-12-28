import type { StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { LoadingButton } from "./loading-button"

function Example() {
  return <LoadingButton loading>Saving</LoadingButton>
}
export default { component: Example, title: "UI/LoadingButton" }
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button")
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toBeDisabled()
  },
}
export const Ready = { render: () => <LoadingButton>Save</LoadingButton> }
