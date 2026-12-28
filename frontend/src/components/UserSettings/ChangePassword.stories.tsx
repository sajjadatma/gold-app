import { Fixture } from "../../../.storybook/Fixture"
import ChangePassword from "./ChangePassword"

export default { component: ChangePassword }
export const Default = {
  render: () => (
    <Fixture>
      <ChangePassword />
    </Fixture>
  ),
}
