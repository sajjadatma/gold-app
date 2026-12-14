import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Input } from "./input"

const meta = {
  component: Input,
  tags: ["ai-generated"],
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { placeholder: "user@example.com", "aria-label": "Email" },
}

export const Filled: Story = {
  args: { defaultValue: "admin@example.com", "aria-label": "Email" },
}

export const Disabled: Story = {
  args: { placeholder: "Disabled", disabled: true, "aria-label": "Disabled" },
}

export const Invalid: Story = {
  args: {
    defaultValue: "not-an-email",
    "aria-invalid": true,
    "aria-label": "Invalid email",
  },
}

export const Typing: Story = {
  args: { placeholder: "Email", "aria-label": "Email" },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText("Email")
    await userEvent.type(input, "a@b.com")
    await expect(input).toHaveValue("a@b.com")
  },
}
