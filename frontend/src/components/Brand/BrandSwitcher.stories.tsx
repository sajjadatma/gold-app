import { Fixture } from "../../../.storybook/Fixture"
import { BrandSwitcher } from "./BrandSwitcher"

export default { component: BrandSwitcher }
export const Default = {
  render: () => (
    <Fixture>
      <BrandSwitcher />
    </Fixture>
  ),
}
