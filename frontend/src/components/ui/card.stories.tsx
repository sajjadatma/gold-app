import type { Meta, StoryObj } from "@storybook/react-vite"

import { Button } from "./button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card"

const meta = {
  component: Card,
  tags: ["ai-generated"],
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Today&apos;s plan</CardTitle>
        <CardDescription>Monday, December 14, 2026</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Nothing planned today.</p>
      </CardContent>
    </Card>
  ),
}

export const WithFooter: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Available credits</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-extrabold">100</p>
      </CardContent>
      <CardFooter>
        <Button size="sm" variant="secondary">
          Credit activity
        </Button>
      </CardFooter>
    </Card>
  ),
}
