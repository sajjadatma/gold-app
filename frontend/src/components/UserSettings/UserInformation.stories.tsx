import { Fixture } from "../../../.storybook/Fixture"
import UserInformation from "./UserInformation"

export default { component: UserInformation }
export const Default = {
  render: () => (
    <Fixture>
      <UserInformation />
    </Fixture>
  ),
}
