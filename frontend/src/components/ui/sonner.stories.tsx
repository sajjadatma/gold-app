import type { StoryContext } from "@storybook/react-vite"
import { toast } from "sonner"
import { expect, fn, waitFor } from "storybook/test"
import preview from "../../../.storybook/preview"
import { Button } from "./button"
import { Toaster } from "./sonner"

const meta = preview.meta({
  component: Toaster,
  beforeEach: () => {
    toast.dismiss()
  },
})
const undo = fn()
function example(
  type: "success" | "error" | "info" | "warning" | "loading",
  message: string,
) {
  return {
    render: () => (
      <>
        <Toaster duration={Infinity} />
        <Button
          onClick={() =>
            toast[type](message, {
              id: "example",
              ...(type === "success"
                ? { action: { label: "بازگردانی", onClick: undo } }
                : {}),
            })
          }
        >
          نمایش پیام
        </Button>
      </>
    ),
    play: async ({ canvas, userEvent }: StoryContext) => {
      await userEvent.click(canvas.getByRole("button", { name: "نمایش پیام" }))
      await waitFor(() => expect(canvas.getByText(message)).toBeVisible())
      if (type === "success") {
        await userEvent.click(canvas.getByRole("button", { name: "بازگردانی" }))
        await expect(undo).toHaveBeenCalled()
        await waitFor(() => expect(canvas.queryByText(message)).toBeNull())
        await userEvent.click(
          canvas.getByRole("button", { name: "نمایش پیام" }),
        )
      }
    },
  }
}
export const Default = meta.story(
  example("success", "محصول به سطل زباله منتقل شد"),
)
export const ErrorState = meta.story(
  example("error", "دریافت موجودی ممکن نشد. دوباره تلاش کنید."),
)
export const Information = meta.story(example("info", "تصویر آمادهٔ دریافت است"))
export const Warning = meta.story(
  example("warning", "اعتبار برای تولید این تصویر کافی نیست."),
)
export const Loading = meta.story(example("loading", "در حال بارگذاری تصویر…"))
