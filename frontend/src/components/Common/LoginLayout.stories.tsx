import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Fixture } from "../../../.storybook/Fixture"
import { LoginLayout } from "./LoginLayout"
export default { parameters: { layout: "fullscreen" }, component: LoginLayout }
export const Default = {
  render: () => (
    <Fixture>
      <LoginLayout>
        <div className="space-y-5">
          <h1>ورود به زرنگار</h1>
          <label htmlFor="LoginLayout-email" className="grid gap-2">
            ایمیل
            <Input
              id="LoginLayout-email"
              type="email"
              dir="ltr"
              placeholder="name@example.com"
            />
          </label>
          <label htmlFor="LoginLayout-password" className="grid gap-2">
            رمز عبور
            <Input id="LoginLayout-password" type="password" />
          </label>
          <Button className="w-full">ادامه</Button>
        </div>
      </LoginLayout>
    </Fixture>
  ),
}
