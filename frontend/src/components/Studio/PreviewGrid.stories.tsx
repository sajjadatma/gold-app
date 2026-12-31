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
