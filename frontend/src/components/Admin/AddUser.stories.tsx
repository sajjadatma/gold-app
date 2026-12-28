import { Fixture } from "../../../.storybook/Fixture"
import AddUser from "./AddUser"

export default { component: AddUser }
export const Default = {
  render: () => (
    <Fixture>
      <AddUser />
    </Fixture>
  ),
}
