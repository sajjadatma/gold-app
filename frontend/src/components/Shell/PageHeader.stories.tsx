import type { Meta, StoryObj } from "@storybook/react-vite"

import { Button } from "@/components/ui/button"
import { PageHeader } from "./PageHeader"

const meta = {
  component: PageHeader,
  tags: ["ai-generated"],
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const TitleAndSubtitle: Story = {
  args: {
    title: "Products",
    subtitle: "Jewelry pieces available for photography.",
  },
}

export const WithActions: Story = {
  args: {
    title: "Brand Profile",
    subtitle: "Validate what was extracted from your existing brand material.",
    actions: (
      <>
        <Button size="sm" variant="outline">
          Activate
        </Button>
        <Button size="sm">Save changes</Button>
      </>
    ),
  },
}
