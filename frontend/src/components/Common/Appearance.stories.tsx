import { Fixture } from "../../../.storybook/Fixture"
import { Appearance } from "./Appearance"

export default { component: Appearance }
export const Default = {
  render: () => (
    <Fixture>
      <Appearance />
    </Fixture>
  ),
}
