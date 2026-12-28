import { Fixture, sampleUser } from "../../../.storybook/Fixture"
import { UserActionsMenu } from "./UserActionsMenu"

export default { component: UserActionsMenu }
export const Default = {
  render: () => (
    <Fixture>
      <UserActionsMenu user={sampleUser} />
    </Fixture>
  ),
}
