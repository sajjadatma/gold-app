import { useForm } from "react-hook-form"
import { expect } from "storybook/test"
import { Button } from "./button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./form"
import { Input } from "./input"

function Example() {
  const form = useForm({ defaultValues: { name: "" } })
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(() => {})}>
        <FormField
          control={form.control}
          name="name"
          rules={{ required: "Required" }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button>Save</Button>
      </form>
    </Form>
  )
}
export default { component: Example, title: "UI/Form" }

import type { StoryObj } from "@storybook/react-vite"
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"))
    await expect(await canvas.findByText("Required")).toBeVisible()
  },
}
