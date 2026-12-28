import { Fixture } from "../../../.storybook/Fixture"
import { LanguageSwitcher } from "./LanguageSwitcher"

export default { component: LanguageSwitcher }
export const Default = {
  render: () => (
    <Fixture>
      <LanguageSwitcher />
    </Fixture>
  ),
}
