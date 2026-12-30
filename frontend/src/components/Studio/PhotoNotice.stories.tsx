import { expect, fn } from "storybook/test"
import preview from "../../../.storybook/preview"
import { PhotoNotice } from "./PhotoNotice"

const meta = preview.meta({ component: PhotoNotice })
const report = {
  width: 450,
  height: 640,
  warnings: ["low_resolution", "likely_blurred"],
  isolated: false,
}
const args = {
  report,
  failed: false,
  accepted: false,
  accept: fn(),
  retry: fn(),
  change: fn(),
}
export const Warning = meta.story({
  args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText("تغییر عکس"))
    await expect(args.change).toHaveBeenCalled()
    await userEvent.click(canvas.getByText("ادامه با همین عکس"))
    await expect(args.accept).toHaveBeenCalled()
    await userEvent.click(canvas.getByText("گزارش بررسی عکس ورودی"))
    await expect(canvas.getByText("450 × 640")).toBeVisible()
  },
})
export const Ready = meta.story({
  args: {
    ...args,
    report: {
      ...report,
      width: 1200,
      height: 1200,
      warnings: [],
      isolated: true,
    },
  },
})
export const Accepted = meta.story({ args: { ...args, accepted: true } })
export const Checking = meta.story({ args: { ...args, report: undefined } })
export const Failed = meta.story({
  args: { ...args, failed: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText("تلاش دوباره"))
    await expect(args.retry).toHaveBeenCalled()
  },
})
