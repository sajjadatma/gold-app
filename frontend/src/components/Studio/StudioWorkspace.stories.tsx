import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { StudioWorkspace } from "./StudioWorkspace"

const meta = preview.meta({
  component: StudioWorkspace,
  args: { search: {} },
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
})

export const Start = meta.story({
  globals: { language: "fa" },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: /ساخت ۹/ }),
    ).toBeDisabled()
    await expect(canvas.getByRole("button", { name: "لوکس" })).toBeVisible()
    await expect(canvas.getByRole("heading", { level: 1 })).toBeVisible()
  },
})
export const Compact = meta.story({
  globals: { language: "en", theme: "dark" },
  decorators: [
    (Story) => (
      <div className="@container mx-auto max-w-sm">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Luxury" }))
    await expect(
      canvas.getByRole("button", { name: "Luxury" }),
    ).toHaveAttribute("aria-pressed", "true")
    await expect(canvas.queryByRole("button", { name: "On model" })).toBeNull()
    await expect(canvas.getByText(/Product lock is required/)).toBeVisible()
  },
})
