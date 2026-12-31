import type { StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import ErrorComponent from "./ErrorComponent"

export default { component: ErrorComponent }
export const Default: StoryObj<typeof ErrorComponent> = {
  parameters: { layout: "fullscreen" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1 })).toBeVisible()
  },
  render: () => (
    <Fixture>
      <ErrorComponent />
    </Fixture>
  ),
}
