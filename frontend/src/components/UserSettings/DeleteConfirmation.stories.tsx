import { Fixture } from "../../../.storybook/Fixture"
import DeleteConfirmation from "./DeleteConfirmation"

export default { component: DeleteConfirmation }
export const Default = {
  render: () => (
    <Fixture>
      <DeleteConfirmation />
    </Fixture>
  ),
}
