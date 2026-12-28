import { Fixture } from "../../../.storybook/Fixture"
import { DashboardPhoto } from "./DashboardPhoto"
export default { component: DashboardPhoto }
export const Default = {
  render: () => (
    <Fixture>
      <DashboardPhoto />
    </Fixture>
  ),
}
