import preview from "../../../.storybook/preview"
import { expect } from "storybook/test"

import { Badge } from "./badge"
import { Button } from "./button"
import { Card, CardContent, CardHeader, CardTitle } from "./card"
import { Input } from "./input"

const meta = preview.meta({
  component: Button,
  tags: ["ai-generated"],
})

export const SystemSpecimen = meta.story({
  render: () => (
    <div className="max-w-md space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Available credits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-3xl font-bold">98</p>
          <Input aria-label="Product name" defaultValue="Moonlight ring" />
          <div className="flex flex-wrap items-center gap-2">
            <Button>Upload photo</Button>
            <Button variant="outline">Cancel</Button>
            <Badge variant="secondary">Ready</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Upload photo" })
    await expect(getComputedStyle(button).backgroundColor).toBe(
      button.closest(".dark") ? "rgb(237, 199, 132)" : "rgb(129, 89, 22)",
    )
    const card = button.closest('[data-slot="card"]') as HTMLElement
    await expect(getComputedStyle(card).borderRadius).toBe("22px")
    const input = canvas.getByRole("textbox", { name: "Product name" })
    await expect(getComputedStyle(input).borderRadius).toBe("14px")
  },
})
