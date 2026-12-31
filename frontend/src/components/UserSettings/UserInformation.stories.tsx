import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import UserInformation from "./UserInformation"

const meta = preview.meta({ component: UserInformation })
export const Default = meta.story({
  render: () => (
    <Fixture>
      <UserInformation />
    </Fixture>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 2 })).toBeVisible()
  },
})
