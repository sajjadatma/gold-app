import type { Meta, StoryObj } from "@storybook/react-vite"
import { Gem } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "./EmptyState"

const meta = {
  component: EmptyState,
  tags: ["ai-generated"],
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const WithAction: Story = {
  args: {
    icon: Gem,
    title: "No products yet",
    hint: "No products yet. Add a jewelry piece and at least one source photo.",
    action: (
      <Button variant="secondary" size="sm">
        New product
      </Button>
    ),
  },
}

export const TitleOnly: Story = {
  args: { icon: Gem, title: "Nothing here" },
}

export const Recovery: Story = {
  args: {
    icon: Gem,
    title: "نتیجه‌ای پیدا نشد",
    hint: "نام محصول را بررسی کنید یا فیلترها را بردارید.",
    action: <Button variant="outline">پاک کردن فیلترها</Button>,
  },
}
