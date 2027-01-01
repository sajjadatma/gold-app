import { expect, fn, waitFor } from "storybook/test"
import preview from "../../../.storybook/preview"
import { BrandKitForm } from "./BrandKit"

const meta = preview.meta({
  component: BrandKitForm,
  args: { onSave: fn(async () => {}) },
})
export const Create = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "نام برند" }),
      "زرنگار",
    )
    await expect(canvas.queryByText("سبک بصری")).not.toBeInTheDocument()
    await expect(canvas.queryAllByRole("radio")).toHaveLength(0)
    await userEvent.click(canvas.getByRole("button", { name: "استوری" }))
    await expect(canvas.getByTestId("kit-preview")).toHaveTextContent("زرنگار")
    await expect(
      canvas.getByRole("button", { name: "استوری" }),
    ).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(canvas.getByRole("button", { name: "ایجاد برند" }))
    await expect(args.onSave).toHaveBeenCalledWith(
      "زرنگار",
      expect.not.objectContaining({ visual_style: expect.anything() }),
    )
  },
})
export const Existing = meta.story({
  args: {
    initialName: "زرنگار",
    existing: true,
    initial: { persian_font: "Vazirmatn" },
  },
})
export const Mobile = meta.story({
  globals: { viewport: { value: "mobile1" } },
  args: { initialName: "زرنگار", existing: true },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("heading", { name: "هویت برند" })).toBeVisible(),
    )
    await expect(
      canvas.getByRole("link", { name: "پیش‌نمایش زنده" }),
    ).toHaveAttribute("href", "#kit-preview")
  },
})
export const Viewer = meta.story({
  args: { initialName: "طلا و جواهر", readOnly: true },
})
export const InvalidColor = meta.story({
  args: { initialName: "طلا", initial: { primary: "#12" } },
})
export const WithLogo = meta.story({
  args: {
    initialName: "گالری زر",
    initialLogo: "/brand-styles.webp",
    existing: true,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "حذف لوگو" }))
    await expect(canvas.queryByRole("img", { name: "لوگوی برند" })).toBeNull()
  },
})
export const SaveFailure = meta.story({
  args: {
    initialName: "زرنگار",
    existing: true,
    onSave: fn(async () => {
      throw new Error("Offline")
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ذخیره تغییرات" }))
    await expect(await canvas.findByRole("alert")).toBeVisible()
  },
})

export const FontSelection = meta.story({
  args: { initialName: "زرنگار", existing: true },
  play: async ({ canvas, canvasElement, userEvent }) => {
    canvas.getByRole("combobox", { name: "فونت فارسی" }).scrollIntoView()
    await userEvent.click(canvas.getByRole("combobox", { name: "فونت فارسی" }))
    const option = Array.from(
      canvasElement.ownerDocument.body.querySelectorAll('[role="option"]'),
    ).find((item) => item.textContent === "وزیرمتن") as HTMLElement
    await waitFor(() => expect(option).toBeVisible())
    await userEvent.click(option)
    await waitFor(() =>
      expect(
        canvas.getByRole("combobox", { name: "فونت فارسی" }),
      ).toHaveTextContent("وزیرمتن"),
    )
  },
})

export const SplitPreview = meta.story({
  args: { initialName: "زرگر", existing: true },
  decorators: [
    (Story) => (
      <div className="@container mx-auto max-w-5xl">
        <Story />
      </div>
    ),
  ],
})

export const PalettePreview = meta.story({
  args: { initialName: "زرگر", existing: true },
  play: async ({ canvas, userEvent }) => {
    const primary = canvas.getByRole("textbox", { name: "رنگ اصلی" })
    await userEvent.clear(primary)
    await userEvent.type(primary, "#123456")
    await expect(canvas.getByTestId("kit-preview")).toHaveStyle({
      color: "rgb(18, 52, 86)",
    })
    await userEvent.click(
      canvas.getByRole("button", { name: "بازنشانی رنگ اصلی" }),
    )
    await expect(primary).toHaveValue("#40332A")
  },
})
