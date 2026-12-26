import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"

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
