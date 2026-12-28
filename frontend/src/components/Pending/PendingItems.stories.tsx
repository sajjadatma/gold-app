import { Fixture } from "../../../.storybook/Fixture"
import PendingItems from "./PendingItems"

export default { component: PendingItems }
export const Default = {
  render: () => (
    <Fixture>
      <PendingItems />
    </Fixture>
  ),
}
