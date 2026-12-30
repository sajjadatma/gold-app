import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, waitFor } from "storybook/test"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { Fixture } from "../../../.storybook/Fixture"
import { ProductDetailTabsList } from "./ProductDetailTabsList"

const meta = { component: ProductDetailTabsList } satisfies Meta<
  typeof ProductDetailTabsList
>
export default meta

export const SourcePhotos: StoryObj<typeof meta> = {
  render: () => (
    <Fixture>
      <Tabs defaultValue="photos">
        <ProductDetailTabsList />
        <TabsContent value="overview">Overview content</TabsContent>
        <TabsContent value="photos">Source photo content</TabsContent>
        <TabsContent value="content">Generated content</TabsContent>
      </Tabs>
    </Fixture>
  ),
  play: async ({ canvas, userEvent }) => {
    const tabs = canvas.getAllByRole("tab")
    await expect(tabs[1]).toHaveAttribute("aria-selected", "true")
    await userEvent.click(tabs[0])
    await expect(tabs[0]).toHaveAttribute("aria-selected", "true")
    // The selected state changes before the panel's entrance transition ends.
    await waitFor(() => expect(canvas.getByText("Overview content")).toBeVisible())
  },
}
