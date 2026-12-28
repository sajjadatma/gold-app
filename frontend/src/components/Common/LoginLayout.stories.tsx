import { Fixture } from "../../../.storybook/Fixture"
import { LoginLayout } from "./LoginLayout"
export default { component: LoginLayout }
export const Default = {
  render: () => (
    <Fixture>
      <LoginLayout>
        <h1>ورود به زرنگار</h1>
      </LoginLayout>
    </Fixture>
  ),
}
