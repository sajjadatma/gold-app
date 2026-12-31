import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Fixture } from "../../../.storybook/Fixture"
import AuthLayout from "./AuthLayout"

export default { parameters: { layout: "fullscreen" }, component: AuthLayout }
export const Default = {
  render: () => (
    <Fixture>
      <AuthLayout>
        <div className="space-y-5">
          <h1>بازیابی رمز عبور</h1>
          <label htmlFor="AuthLayout-email" className="grid gap-2">
            ایمیل
            <Input
              id="AuthLayout-email"
              type="email"
              dir="ltr"
              placeholder="name@example.com"
            />
          </label>

          <Button className="w-full">ادامه</Button>
        </div>
      </AuthLayout>
    </Fixture>
  ),
}
