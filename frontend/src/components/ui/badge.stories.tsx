import type { Meta, StoryObj } from "@storybook/react-vite"

import { Badge } from "./badge"

const meta = {
  component: Badge,
  tags: ["ai-generated"],
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { children: "Active" },
}

export const Secondary: Story = {
  args: { children: "Draft", variant: "secondary" },
}

export const Outline: Story = {
  args: { children: "Owner", variant: "outline" },
}

export const Destructive: Story = {
  args: { children: "Failed", variant: "destructive" },
}

export const StatusGroup: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge>فعال</Badge>
      <Badge variant="secondary">پیش‌نویس</Badge>
      <Badge variant="destructive">ناموفق</Badge>
    </div>
  ),
}
