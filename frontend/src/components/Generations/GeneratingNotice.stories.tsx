import { Fixture } from "../../../.storybook/Fixture"
import { GeneratingNotice } from "./GeneratingNotice"

export default { component: GeneratingNotice }
export const Default = {
  render: () => (
    <Fixture>
      <GeneratingNotice />
    </Fixture>
  ),
}
