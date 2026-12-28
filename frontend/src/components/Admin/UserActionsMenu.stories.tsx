import type { StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { Fixture, sampleUser } from "../../../.storybook/Fixture"
import { UserActionsMenu } from "./UserActionsMenu"

export default { component: UserActionsMenu }
export const Default: StoryObj = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toHaveAccessibleName(
      /member@example.com/,
    )
  },
  render: () => (
    <Fixture>
      <UserActionsMenu
        user={{ ...sampleUser, id: "member", email: "member@example.com" }}
      />
    </Fixture>
  ),
}
