import { Fixture } from "../../../.storybook/Fixture"
import AuthLayout from "./AuthLayout"

export default { component: AuthLayout }
export const Default = {
  render: () => (
    <Fixture>
      <AuthLayout>
        <h1>ورود به زرنگار</h1>
      </AuthLayout>
    </Fixture>
  ),
}
