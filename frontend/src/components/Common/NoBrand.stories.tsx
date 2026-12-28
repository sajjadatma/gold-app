import { Fixture } from "../../../.storybook/Fixture"
import { NoBrand } from "./NoBrand"

export default { component: NoBrand }
export const Default = {
  render: () => (
    <Fixture empty>
      <NoBrand />
    </Fixture>
  ),
}
