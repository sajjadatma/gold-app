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

export const NarrowKeyboard: StoryObj<typeof Example> = {
  render: () => (
    <Tabs dir="rtl" defaultValue="a" className="max-w-48">
      <TabsList aria-label="تنظیمات">
        <TabsTrigger value="a">اطلاعات کاربر</TabsTrigger>
        <TabsTrigger value="b">زبان و منطقه</TabsTrigger>
        <TabsTrigger value="c">تغییر رمز عبور</TabsTrigger>
      </TabsList>
      <TabsContent value="a">پروفایل</TabsContent>
      <TabsContent value="b">فارسی</TabsContent>
      <TabsContent value="c">امنیت</TabsContent>
    </Tabs>
  ),
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("tab", { selected: true }).focus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(
      canvas.getByRole("tab", { name: "زبان و منطقه" }),
    ).toHaveAttribute("aria-selected", "true")
  },
}
