import { Fixture } from "../../../.storybook/Fixture"
import NotFound from "./NotFound"

export default { component: NotFound }
export const Default = {
  render: () => (
    <Fixture>
      <NotFound />
    </Fixture>
  ),
}
