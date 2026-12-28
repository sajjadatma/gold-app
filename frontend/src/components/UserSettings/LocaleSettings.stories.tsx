import { Fixture } from "../../../.storybook/Fixture"
import LocaleSettings from "./LocaleSettings"

export default { component: LocaleSettings }
export const Default = {
  render: () => (
    <Fixture>
      <LocaleSettings />
    </Fixture>
  ),
}
