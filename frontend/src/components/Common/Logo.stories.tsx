import { Fixture } from "../../../.storybook/Fixture"
import Logo from "./Logo"

export default { component: Logo }
export const Default = {
  render: () => (
    <Fixture>
      <Logo asLink={false} />
    </Fixture>
  ),
}

export const AppIcon = { render: () => <Logo asLink={false} variant="icon" /> }
