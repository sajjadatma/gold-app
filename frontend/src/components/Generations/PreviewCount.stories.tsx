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
  args: { count: 1, limit: 10, units: 1, onChange: fn() },
})
export const Single = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.selectOptions(canvas.getByRole("combobox"), "3")
    await expect(args.onChange).toHaveBeenCalledWith(3)
  },
})
export const Multiple = meta.story({ args: { count: 5, units: 5 } })
export const Pending = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toBeDisabled()
  },
})
