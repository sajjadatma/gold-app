import { Fixture } from "../../../.storybook/Fixture"
import ErrorComponent from "./ErrorComponent"

export default { component: ErrorComponent }
export const Default = {
  render: () => (
    <Fixture>
      <ErrorComponent />
    </Fixture>
  ),
}
