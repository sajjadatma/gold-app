import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import DeleteAccount from "./DeleteAccount"

const meta = preview.meta({ component: DeleteAccount })
export const Default = meta.story({
  render: () => (
    <Fixture>
      <DeleteAccount />
    </Fixture>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 2 })).toBeVisible()
  },
})
