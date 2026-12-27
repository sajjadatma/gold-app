import { expect } from "storybook/test"
import preview from "../../../.storybook/preview"

import { HeaderDateTime } from "./HeaderDateTime"

const meta = preview.meta({
  component: HeaderDateTime,
  tags: ["ai-generated"],
})

export const PersianDateTime = meta.story({
  args: { now: new Date("2026-03-21T11:00:00Z") },
  play: async ({ canvas }) => {
    const time = canvas.getByText(/فروردین/)
    await expect(time).toBeVisible()
    await expect(canvas.getByText("۱۴:۳۰")).toBeVisible()
    const clock = time.closest("time")
    await expect(clock).toHaveAttribute("datetime", "2026-03-21T11:00:00.000Z")
  },
})
