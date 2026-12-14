import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { PasswordInput } from "./password-input"

const meta = {
  component: PasswordInput,
  tags: ["ai-generated"],
} satisfies Meta<typeof PasswordInput>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { placeholder: "••••••••", "aria-label": "Password" },
}

export const Filled: Story = {
  args: { defaultValue: "correct-horse-battery", "aria-label": "Password" },
}

export const Invalid: Story = {
  args: {
    defaultValue: "short",
    "aria-invalid": true,
    "aria-label": "Password",
  },
}

export const ToggleVisibility: Story = {
  args: { defaultValue: "secret-gold", "aria-label": "Password" },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Password")
    await expect(input).toHaveAttribute("type", "password")
    await canvas.getByRole("button", { name: /show|نمایش/i }).click()
    await expect(input).toHaveAttribute("type", "text")
    await canvas.getByRole("button", { name: /hide|پنهان/i }).click()
    await expect(input).toHaveAttribute("type", "password")
  },
}

export const Disabled: Story = {
  args: { placeholder: "Disabled", disabled: true, "aria-label": "Disabled" },
}
