import { Fixture } from "../../../.storybook/Fixture"
import DeleteAccount from "./DeleteAccount"

export default { component: DeleteAccount }
export const Default = {
  render: () => (
    <Fixture>
      <DeleteAccount />
    </Fixture>
  ),
}
