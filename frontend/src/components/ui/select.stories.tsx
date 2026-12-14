import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, within } from "storybook/test"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select"

const meta = {
  component: SelectTrigger,
  tags: ["ai-generated"],
} satisfies Meta<typeof SelectTrigger>

export default meta
type Story = StoryObj<typeof meta>

export const Unselected: Story = {
  render: () => (
    <Select>
      <SelectTrigger id="demo-category" className="w-48" aria-label="Category">
        <SelectValue placeholder="Choose a category" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="rings">Rings</SelectItem>
        <SelectItem value="necklaces">Necklaces</SelectItem>
        <SelectItem value="earrings">Earrings</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const OpenAndChoose: Story = {
  render: () => (
    <Select>
      <SelectTrigger id="demo-format" className="w-48" aria-label="Format">
        <SelectValue placeholder="Choose a format" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="post">Post</SelectItem>
        <SelectItem value="story">Story</SelectItem>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvas, canvasElement }) => {
    await canvas.getByRole("combobox", { name: "Format" }).click()
    const portal = within(canvasElement.ownerDocument.body)
    await portal.getByRole("option", { name: "Story" }).click()
    await expect(
      canvas.getByRole("combobox", { name: "Format" }),
    ).toHaveTextContent("Story")
  },
}

export const Small: Story = {
  render: () => (
    <Select>
      <SelectTrigger
        id="demo-compact"
        size="sm"
        className="w-40"
        aria-label="Compact"
      >
        <SelectValue placeholder="Compact" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="a">Option A</SelectItem>
        <SelectItem value="b">Option B</SelectItem>
      </SelectContent>
    </Select>
  ),
}
