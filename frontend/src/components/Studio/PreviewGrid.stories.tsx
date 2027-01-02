import { expect, fn } from "storybook/test"
import preview from "../../../.storybook/preview"
import { PreviewGrid } from "./PreviewGrid"

const meta = preview.meta({ component: PreviewGrid })
const args = { url: "/studio/campaign.webp", selected: null, choose: fn() }
export const Loading = meta.story({ args: { ...args, url: undefined } })
export const Selected = meta.story({ args: { ...args, selected: 3 } })
export const Ready = meta.story({
  args,
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getAllByRole("button", { name: /پیش‌نمایش تصویر|Image preview/ }),
    ).toHaveLength(9)
    await userEvent.click(canvas.getByRole("button", { name: "پیشنهاد ۹" }))
    await expect(args.choose).toHaveBeenCalledWith(8)
  },
})

export const SmallSelection = meta.story({
  args: { ...args, selected: 4 },
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
})

export const CheckedSuggestions = meta.story({
  args: {
    ...args,
    checks: Array.from({ length: 9 }, (_, i) => ({
      status: i === 2 ? "suspect" : i === 4 ? "inconclusive" : "similar",
      view: 0,
    })),
  },
  play: async ({ canvas, userEvent, args }) => {
    const suspect = canvas.getByRole("button", { name: "پیشنهاد ۳" })
    await expect(suspect).toHaveAccessibleDescription("احتمال تغییر محصول")
    await expect(
      canvas.getByRole("button", { name: "پیشنهاد ۵" }),
    ).toHaveAccessibleDescription("شواهد ناکافی")
    await userEvent.click(suspect)
    await expect(args.choose).toHaveBeenCalledWith(2)
  },
})

export const MissingBracelet = meta.story({
  args: {
    ...args,
    choose: fn(),
    checks: Array.from({ length: 9 }, (_, i) => ({
      status: i === 7 ? "unavailable" : "inconclusive",
      view: 0,
    })),
  },
  play: async ({ canvas, userEvent, args }) => {
    const missing = canvas.getByRole("button", { name: "پیشنهاد ۸" })
    await expect(missing).toBeDisabled()
    await expect(missing).toHaveAccessibleDescription(
      "محصول مرجع در این تصویر پیدا نشد",
    )
    await expect(
      canvas.getAllByRole("button", {
        name: /پیش‌نمایش تصویر|Image preview/,
      })[7],
    ).toBeEnabled()
    await expect(args.choose).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("button", { name: "پیشنهاد ۳" }))
    await expect(args.choose).toHaveBeenCalledWith(2)
  },
})
