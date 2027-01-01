import { expect, fn } from "storybook/test"
import preview from "../../../.storybook/preview"
import { SmartPicker } from "./SmartPicker"

const meta = preview.meta({ component: SmartPicker })
const args = {
  ready: true,
  disabled: false,
  preview: 10,
  final: 6,
  submit: fn(),
  classic: fn(),
}
export const Empty = meta.story({ args: { ...args, ready: false } })
export const Unavailable = meta.story({ args: { ...args, disabled: true } })
export const Ready = meta.story({
  args,
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/هزینهٔ آن جداگانه/)).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "روی مدل" }))
    await expect(canvas.getByRole("combobox")).toBeVisible()
    await expect(canvas.getByRole("button", { name: /ساخت ۹/ })).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: "لوکس" }))
    await userEvent.click(canvas.getByRole("button", { name: /ساخت ۹/ }))
    await expect(args.submit).toHaveBeenCalledWith(
      { action: "start", style: "luxury", category: null },
      "",
    )
  },
})

export const EnglishPicker = meta.story({
  globals: { language: "en" },
  args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "On model" }),
    )
    await expect(
      canvas.getByRole("combobox", { name: "Jewelry type" }),
    ).toBeVisible()
  },
})

export const CompactSelection = meta.story({
  args,
  globals: { theme: "dark", language: "fa" },
  decorators: [
    (Story) => (
      <div className="@container max-w-[18rem]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const style = canvas.getByRole("button", { name: "لوکس" })
    await userEvent.click(style)
    await expect(style).toHaveAttribute("aria-pressed", "true")
    await expect(canvas.getAllByRole("button", { pressed: true })).toHaveLength(
      1,
    )
  },
})

export const FractionalCredits = meta.story({
  args: { ...args, preview: 10.99, final: 6.75 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /ساخت ۹/ }),
    ).toHaveTextContent(/۱۰ زر/)
    await expect(canvas.getByText(/۶ زر/)).toBeVisible()
  },
})
