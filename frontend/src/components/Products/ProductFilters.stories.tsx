import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, screen } from "storybook/test"

import { ProductFilters } from "./ProductFilters"

const meta = {
  component: ProductFilters,
  tags: ["ai-generated"],
} satisfies Meta<typeof ProductFilters>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    values: { q: "", status: "active", sort: "newest" },
    onChange: fn(),
    onClear: fn(),
    resultCount: 128,
  },
}

export const WithActiveFilters: Story = {
  args: {
    values: {
      q: "انگشتر",
      category: "ring",
      status: "all",
      readiness: "ready",
      sort: "price_asc",
    },
    onChange: fn(),
    onClear: fn(),
    resultCount: 12,
  },
}

export const EmptyResult: Story = {
  args: {
    values: { q: "nonexistent", status: "active", sort: "newest" },
    onChange: fn(),
    onClear: fn(),
    resultCount: 0,
  },
}

export const ToggleFilters: Story = {
  args: Default.args,
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: /Filters|فیلترها/ })
    await userEvent.click(toggle)
    await expect(
      canvas.getByRole("combobox", { name: /Category|دسته‌بندی/ }),
    ).toBeInTheDocument()
    await userEvent.click(
      canvas.getByRole("combobox", { name: /^(Status|وضعیت)$/ }),
    )
    await expect(screen.queryByRole("option", { name: "سطل زباله" })).toBeNull()
  },
}

export const CompactView: Story = {
  args: { ...Default.args, view: "grid", onViewChange: fn() },
  decorators: [
    (Story) => (
      <div className="@container max-w-xs">
        <Story />
      </div>
    ),
  ],
}
