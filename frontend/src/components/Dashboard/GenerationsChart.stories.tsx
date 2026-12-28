import { Fixture } from "../../../.storybook/Fixture"
import GenerationsChart from "./GenerationsChart"

export default { component: GenerationsChart }
export const Default = {
  render: () => (
    <Fixture>
      <GenerationsChart />
    </Fixture>
  ),
}
