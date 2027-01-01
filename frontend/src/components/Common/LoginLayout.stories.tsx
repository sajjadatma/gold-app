import { expect } from "storybook/test"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { LoginLayout } from "./LoginLayout"

const meta = preview.meta({
  parameters: { layout: "fullscreen" },
  component: LoginLayout,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
  args: {
    children: (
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
    ),
  },
})
export const Default = meta.story({})
export const Compact = meta.story({
  globals: { theme: "dark", viewport: { value: "mobile1" } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText("ایمیل"))
    await userEvent.tab()
    await expect(canvas.getByLabelText("رمز عبور")).toHaveFocus()
  },
})
