import { Fixture, sampleUser } from "../../../.storybook/Fixture"
import User from "./User"

export default { component: User }
export const Default = {
  render: () => (
    <Fixture>
      <User user={sampleUser} />
    </Fixture>
  ),
}
