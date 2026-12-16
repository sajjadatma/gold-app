import type { Meta, StoryObj } from "@storybook/react-vite"

import { MaterialSymbol } from "./MaterialSymbol"

const meta = {
  component: MaterialSymbol,
  tags: ["ai-generated"],
} satisfies Meta<typeof MaterialSymbol>

export default meta
type Story = StoryObj<typeof meta>

export const Outline: Story = {
  args: { name: "diamond", size: 24 },
}

export const Filled: Story = {
  args: { name: "diamond", fill: true, size: 24 },
}

export const NavGlyphs: Story = {
  args: { name: "dashboard" },
  render: () => (
    <div className="flex items-center gap-4 text-muted-foreground">
      {[
        "dashboard",
        "auto_awesome",
        "diamond",
        "description",
        "share",
        "group",
      ].map((name) => (
        <MaterialSymbol key={name} name={name} size={22} />
      ))}
    </div>
  ),
}
