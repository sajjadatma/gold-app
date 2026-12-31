import type { StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import NotFound from "./NotFound"

export default { component: NotFound }
export const Default: StoryObj<typeof NotFound> = {
  parameters: { layout: "fullscreen" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1 })).toBeVisible()
  },
  render: () => (
    <Fixture>
      <NotFound />
    </Fixture>
  ),
}
