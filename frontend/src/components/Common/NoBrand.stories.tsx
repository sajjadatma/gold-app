import type { StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import { NoBrand } from "./NoBrand"

export default { component: NoBrand }
export const Default: StoryObj<typeof NoBrand> = {
  parameters: { layout: "fullscreen" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1 })).toBeVisible()
  },
  render: () => (
    <Fixture empty>
      <NoBrand />
    </Fixture>
  ),
}
