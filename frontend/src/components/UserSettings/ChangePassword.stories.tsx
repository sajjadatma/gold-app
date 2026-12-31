import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import ChangePassword from "./ChangePassword"

const meta = preview.meta({ component: ChangePassword })
export const Default = meta.story({
  render: () => (
    <Fixture>
      <ChangePassword />
    </Fixture>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 2 })).toBeVisible()
  },
})
