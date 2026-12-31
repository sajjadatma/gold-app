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

export const FormFieldWidth: Story = {
  render: () => (
    <div className="grid w-96 grid-cols-2 gap-4">
      <div className="grid gap-2">
        <label htmlFor="demo-name">Name</label>
        <input
          id="demo-name"
          className="h-11 w-full rounded-lg border px-3 text-sm"
        />
      </div>
      <div className="grid gap-2">
        <label htmlFor="demo-category">Category</label>
        <Select>
          <SelectTrigger id="demo-category" aria-label="Category">
            <SelectValue placeholder="Choose a category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="rings">Rings</SelectItem>
            <SelectItem value="necklaces">Necklaces</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Category" })
    const input = canvas.getByLabelText("Name")
    await expect(Math.round(trigger.getBoundingClientRect().width)).toBe(
      Math.round(input.getBoundingClientRect().width),
    )
  },
}

export const MobileRtlOptions: Story = {
  render: () => (
    <div dir="rtl" style={{ width: 260 }}>
      <Select dir="rtl" defaultValue="one">
        <SelectTrigger aria-label="دسته‌بندی">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="one">انگشتر</SelectItem>
          <SelectItem value="two">گردنبند</SelectItem>
          <SelectItem value="three">گوشواره</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await canvas.getByRole("combobox").click()
    const body = within(canvasElement.ownerDocument.body)
    await expect(body.getByRole("option", { name: "گردنبند" })).toBeVisible()
    await body.getByRole("option", { name: "گوشواره" }).click()
    await expect(canvas.getByRole("combobox")).toHaveTextContent("گوشواره")
  },
}

export const LongBrand: Story = {
  render: () => (
    <Select defaultValue="brand">
      <SelectTrigger aria-label="برند" className="max-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="brand">گالری طلا و جواهرات دست‌ساز زرنگار</SelectItem>
      </SelectContent>
    </Select>
  ),
}
