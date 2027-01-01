import { expect, fn } from "storybook/test"
import preview from "../../../.storybook/preview"
import { ProductReview } from "./ProductReview"

const meta = preview.meta({ component: ProductReview })
const args = { ready: true, pending: false, failed: false, confirm: fn() }

export const VerifyDetails = meta.story({
  args,
  play: async ({ canvas, userEvent, args }) => {
    const submit = canvas.getByRole("button")
    const checks = canvas.getAllByRole("checkbox")
    await expect(checks).toHaveLength(3)
    for (const check of checks) {
      await expect(submit).toBeDisabled()
      await userEvent.click(check)
    }
    await userEvent.click(checks[1])
    await expect(submit).toBeDisabled()
    await expect(args.confirm).not.toHaveBeenCalled()
    await userEvent.click(checks[1])
    await userEvent.click(submit)
    await expect(args.confirm).toHaveBeenCalledTimes(1)
  },
})
export const WaitingForImages = meta.story({
  args: { ...args, ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toBeDisabled()
    for (const check of canvas.getAllByRole("checkbox"))
      await expect(check).toBeDisabled()
  },
})
export const Saving = meta.story({ args: { ...args, pending: true } })
export const Retry = meta.story({
  args: { ...args, failed: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toBeVisible()
  },
})
