import { expect, fn, waitFor } from "storybook/test"
import preview from "../../../.storybook/preview"
import { PhotoEditor } from "./PhotoEditor"

const meta = preview.meta({
  component: PhotoEditor,
  decorators: [
    (Story) => (
      <div className="@container mx-auto max-w-5xl">
        <Story />
      </div>
    ),
  ],
})
const args = {
  src: "/studio/campaign.webp",
  ratio: "1:1",
  cost: 4,
  pending: false,
  close: fn(),
  submit: fn(),
}
export const Manual = meta.story({
  args,
  play: async ({ canvas, args, userEvent }) => {
    const save = canvas.getByRole("button", { name: /ذخیره نسخه/ })
    await expect(save).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: /استوری/ }))
    await waitFor(() => expect(save).toBeEnabled())
    await userEvent.click(save)
    await expect(args.submit).toHaveBeenCalledWith({
      adjustments: expect.objectContaining({ ratio: "9:16" }),
    })
  },
})
export const Smart = meta.story({
  args,
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "هوشمند" }))
    const save = canvas.getByRole("button", { name: /ویرایش هوشمند/ })
    await expect(save).toBeDisabled()
    await userEvent.click(
      canvas.getByRole("button", { name: "نور طبیعی پنجره اضافه کن" }),
    )
    await waitFor(() => expect(save).toBeEnabled())
    await userEvent.click(save)
    await expect(args.submit).toHaveBeenCalledWith({
      instruction: "نور طبیعی پنجره اضافه کن",
    })
  },
})
export const Saving = meta.story({ args: { ...args, pending: true } })
export const Unavailable = meta.story({
  args: { ...args, cost: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "هوشمند" }))
    await expect(canvas.getByRole("alert")).toBeVisible()
  },
})
export const Failed = meta.story({
  args: { ...args, error: "ویرایش ثبت نشد. دوباره تلاش کن." },
})

export const ProtectedProduct = meta.story({
  args: { ...args, locked: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/ویرایش فقط روی پس‌زمینه/)).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "هوشمند" }))
    await expect(
      canvas.queryByRole("button", { name: "لباس مدل را مشکی کن" }),
    ).not.toBeInTheDocument()
  },
})
