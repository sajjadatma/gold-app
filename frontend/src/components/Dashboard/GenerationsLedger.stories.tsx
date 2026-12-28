import { Fixture } from "../../../.storybook/Fixture"
import GenerationsLedger from "./GenerationsLedger"

export default { component: GenerationsLedger }
export const Default = {
  render: () => (
    <Fixture>
      <GenerationsLedger />
    </Fixture>
  ),
}
