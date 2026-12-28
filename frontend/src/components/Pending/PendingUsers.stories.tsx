import { Fixture } from "../../../.storybook/Fixture"
import PendingUsers from "./PendingUsers"

export default { component: PendingUsers }
export const Default = {
  render: () => (
    <Fixture>
      <PendingUsers />
    </Fixture>
  ),
}
