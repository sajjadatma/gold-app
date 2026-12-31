import { expect } from "storybook/test"
import preview from "../../../.storybook/preview"
import { PhotoGuide } from "./PhotoGuide"

const meta = preview.meta({ component: PhotoGuide })
export const Empty = meta.story({ args: { count: 0 } })
export const Recommended = meta.story({
  args: { category: "ring", count: 3 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("راهنمای زاویه‌ها"))
    await expect(canvas.getByText(/ارتفاع نگین/)).toBeVisible()
  },
})
export const Full = meta.story({ args: { category: "bracelet", count: 5 } })

export const CompactGuide = meta.story({
  args: { category: "ring", count: 2 },
  decorators: [
    (Story) => (
      <div className="max-w-64">
        <Story />
      </div>
    ),
  ],
})
