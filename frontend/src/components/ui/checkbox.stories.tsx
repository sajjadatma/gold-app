import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Checkbox } from "./checkbox"
import { Label } from "./label"

const meta = {
  component: Checkbox,
  tags: ["ai-generated"],
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const Unchecked: Story = {
  args: { "aria-label": "Consent recorded" },
}

export const Checked: Story = {
  args: { defaultChecked: true, "aria-label": "Consent recorded" },
}

export const Disabled: Story = {
  args: { disabled: true, "aria-label": "Consent recorded" },
}

export const WithLabel: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Checkbox id="consent-check" />
      <Label htmlFor="consent-check" className="font-normal">
        Consent recorded
      </Label>
    </div>
  ),
}

export const Toggle: Story = {
  args: { "aria-label": "Consent recorded" },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox", { name: "Consent recorded" })
    await expect(box).not.toBeChecked()
    await box.click()
    await expect(box).toBeChecked()
  },
}
