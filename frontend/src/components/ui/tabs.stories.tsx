import { expect, waitFor } from "storybook/test"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs"

function Example() {
  return (
    <Tabs defaultValue="a">
      <TabsList>
        <TabsTrigger value="a">Info</TabsTrigger>
        <TabsTrigger value="b">Photos</TabsTrigger>
      </TabsList>
      <TabsContent value="a">Ring</TabsContent>
      <TabsContent value="b">Empty</TabsContent>
    </Tabs>
  )
}
export default { component: Example, title: "UI/Tabs" }

import type { StoryObj } from "@storybook/react-vite"
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("Photos"))
    await waitFor(() => expect(canvas.getByText("Empty")).toBeVisible())
  },
}
