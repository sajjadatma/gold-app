import type { Meta, StoryObj } from "@storybook/react-vite"

import { Input } from "./input"
import { Label } from "./label"

const meta = {
  component: Label,
  tags: ["ai-generated"],
} satisfies Meta<typeof Label>

export default meta
type Story = StoryObj<typeof meta>

export const Standalone: Story = {
  args: { children: "Brand name" },
}

export const WithInput: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      <Label htmlFor="brand-name">Brand name</Label>
      <Input id="brand-name" placeholder="e.g. Lumin Jewels" />
    </div>
  ),
}
