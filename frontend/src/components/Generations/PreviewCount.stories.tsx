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
  args: { count: 1, limit: 10, onChange: fn() },
})
export const Single = meta.story({
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("combobox"))
    const option = await canvasElement.ownerDocument.body.querySelector('[role="option"][data-state="unchecked"]')
    await expect(option).toBeTruthy()
    const target = Array.from(canvasElement.ownerDocument.body.querySelectorAll('[role="option"]'))[2] as HTMLElement
    await userEvent.click(target)
    await expect(args.onChange).toHaveBeenCalledWith(3)
  },
})
export const Multiple = meta.story({
  args: { count: 5 },
})
export const Pending = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toBeDisabled()
  },
})
