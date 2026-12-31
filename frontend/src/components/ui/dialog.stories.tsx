import { expect, screen, waitFor } from "storybook/test"
import { Button } from "./button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./dialog"

function Example() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Open</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>جزئیات محصول و اطلاعات تکمیلی انگشتر</DialogTitle>
        <DialogDescription>Ring SKU ۱۲۳</DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
export default { component: Example, title: "UI/Dialog" }

import type { StoryObj } from "@storybook/react-vite"
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible())
    await userEvent.keyboard("{Escape}")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  },
}

export const CompactSheet: StoryObj<typeof Example> = {
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    const dialog = await screen.findByRole("dialog")
    await expect(dialog).toHaveAccessibleName(
      "جزئیات محصول و اطلاعات تکمیلی انگشتر",
    )
    await expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth + 1)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(trigger).toHaveFocus())
  },
}
