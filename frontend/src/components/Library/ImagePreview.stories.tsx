import { expect, screen, waitFor } from "storybook/test"
import preview from "../../../.storybook/preview"
import { ImagePreview } from "./ImagePreview"

const meta = preview.meta({
  component: ImagePreview,
  tags: ["ai-generated"],
  decorators: [
    (Story) => (
      <div className="size-64">
        <Story />
      </div>
    ),
  ],
})

export const Jewelry = meta.story({
  args: {
    caption: "تصویر نهایی · سه‌شنبه",
    children: (
      <img
        alt="انگشتر"
        src="/studio/campaign.webp"
        className="size-full object-contain"
      />
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const image = canvas.getByRole("button")
    await userEvent.click(image)
    const viewer = await screen.findByRole("dialog")
    await expect(viewer).toHaveTextContent("سه‌شنبه")
    await userEvent.click(
      screen.getByRole("button", { name: /بزرگ‌تر|Zoom in/ }),
    )
    await expect(viewer).toHaveTextContent(/۱۵۰%|150%/)
    await userEvent.click(
      screen.getByRole("button", { name: /نمایش کامل عکس|Fit image/ }),
    )
    await expect(viewer).toHaveTextContent(/۱۰۰%|100%/)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(image).toHaveFocus())
  },
})
