import type { Meta, StoryObj } from "@storybook/react-vite"

import { Textarea } from "./textarea"

const meta = {
  component: Textarea,
  tags: ["ai-generated"],
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { placeholder: "Style notes", "aria-label": "Style notes" },
}

export const Filled: Story = {
  args: {
    defaultValue: "Keep the background warm ivory.",
    "aria-label": "Style notes",
  },
}
