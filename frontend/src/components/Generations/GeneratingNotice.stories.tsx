import { Fixture } from "../../../.storybook/Fixture"
import { GeneratingNotice } from "./GeneratingNotice"

export default { component: GeneratingNotice }
export const Default = {
  render: () => (
    <Fixture>
      <GeneratingNotice />
    </Fixture>
  ),
}
export const Processing = {
  render: () => (
    <Fixture>
      <GeneratingNotice
        progress={63}
        label="در حال آماده‌سازی ۹ پیشنهاد برای محصول شما…"
        description="در حال پردازش تصویر"
      />
    </Fixture>
  ),
}
export const Inline = {
  render: () => (
    <Fixture>
      <GeneratingNotice variant="inline" progress={35} />
    </Fixture>
  ),
}

export const WaitingForProvider = {
  render: () => (
    <Fixture>
      <GeneratingNotice
        progress={0}
        label="در حال ساخت عکس نهایی…"
        description="در حال پردازش تصویر"
      />
    </Fixture>
  ),
}
export const Queued = {
  render: () => (
    <Fixture>
      <GeneratingNotice
        label="در حال ساخت عکس نهایی…"
        description="در صف تولید"
      />
    </Fixture>
  ),
}
