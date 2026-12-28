import { Fixture } from "../../../.storybook/Fixture"
import { CreationSteps } from "./CreationSteps"

export default { component: CreationSteps }
export const Default = {
  render: () => (
    <Fixture>
      <CreationSteps step={3} />
    </Fixture>
  ),
}
