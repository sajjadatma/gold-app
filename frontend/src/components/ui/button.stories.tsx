import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Button } from "./button"

const meta = {
  component: Button,
  tags: ["ai-generated"],
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {
  args: { children: "New product" },
}

export const Tonal: Story = {
  args: { children: "Generate image", variant: "secondary" },
}

export const Outlined: Story = {
  args: { children: "Cancel", variant: "outline" },
}

export const Text: Story = {
  args: { children: "View all", variant: "ghost" },
}

export const Destructive: Story = {
  args: { children: "Delete account", variant: "destructive" },
}

export const Small: Story = {
  args: { children: "Small", size: "sm" },
}

export const Large: Story = {
  args: { children: "Large", size: "lg" },
}

export const Disabled: Story = {
  args: { children: "Disabled", disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /disabled/i })).toBeDisabled()
  },
}

export const LinkVariant: Story = {
  args: { children: "Learn more", variant: "link" },
}

export const CssCheck: Story = {
  args: { children: "Submit" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /submit/i })
    // default (M3 filled) uses bg-primary — --primary is #7a5900 in light mode.
    await expect(getComputedStyle(button).backgroundColor).toBe(
      "rgb(122, 89, 0)",
    )
  },
}
