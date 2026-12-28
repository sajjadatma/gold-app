import { Fixture } from "../../../.storybook/Fixture"
import { BrandSectionNav } from "./BrandSectionNav"

export default { component: BrandSectionNav }
export const Default = {
  render: () => (
    <Fixture>
      <BrandSectionNav />
    </Fixture>
  ),
}
