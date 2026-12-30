import { expect, fn } from "storybook/test"
import preview from "../../../.storybook/preview"
import { PhotoNotice } from "./PhotoNotice"

const meta = preview.meta({ component: PhotoNotice })
const report = {
  readiness: 55,
  analysis_status: "available" as const,
  width: 450,
  height: 640,
  warnings: ["low_resolution", "likely_blurred"],
  isolated: false,
}
const args = {
  report,
  failed: false,
  accepted: false,
  analyze: fn(),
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
      readiness: 95,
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

export const Analyze = meta.story({
  args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Gemini/ }))
    await expect(args.analyze).toHaveBeenCalledTimes(1)
  },
})
export const Processing = meta.story({ args: { ...args, busy: true } })
export const Uncertain = meta.story({
  args: { ...args, report: { ...report, analysis_status: "uncertain" } },
})
export const Saved = meta.story({
  args: {
    ...args,
    report: {
      ...report,
      analysis_status: "completed",
      score: 87,
      assessment: {
        category: "ring",
        focus: 90,
        lighting: 80,
        framing: 70,
        detail: 100,
        advice: "برای نمایش بهتر نگین، نور ملایم‌تر را امتحان کنید.",
        styles: ["black", "macro"],
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/۸۷٪/)).toBeVisible()
    await expect(canvas.queryByRole("button", { name: /Gemini/ })).toBeNull()
  },
})
