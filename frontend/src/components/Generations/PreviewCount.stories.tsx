import { expect, fn } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { PreviewCount } from "./PreviewCount"

const meta = preview.meta({
  component: PreviewCount,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
  args: { count: 1, limit: 10, units: 6, onChange: fn() },
})
export const Single = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.selectOptions(canvas.getByRole("combobox"), "3")
    await expect(args.onChange).toHaveBeenCalledWith(3)
  },
})
export const Multiple = meta.story({
  args: { count: 5, units: 30 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/1K.*[۶6] زر/)).toBeVisible()
  },
})
export const Pending = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toBeDisabled()
  },
})

export const Sheet = meta.story({
  args: { count: 4, units: 16, sheet: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/4K.*(۱۶|16) زر/)).toBeVisible()
  },
})
